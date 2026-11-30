import mongoose from 'mongoose';
import { Patient } from './models/Patient.js';
import { Observation } from './models/Observation.js';
import { Alert } from './models/Alert.js';
import { MOCK_PATIENTS, MOCK_OBSERVATIONS_BY_CODE } from './data/mockData.js';
import { evaluateObservation, SIMULATION_DISCLAIMER } from './services/riskEngine.js';

let dataMode = 'mock-memory';
let mockSeq = 1;
const nextId = (prefix) => `${prefix}-${mockSeq++}`;

// In-memory store used when MongoDB is unavailable
const memory = {
  patients: [],
  observations: [],
  alerts: []
};

function initMockMemory() {
  memory.patients = [];
  memory.observations = [];
  memory.alerts = [];
  mockSeq = 1;

  for (const p of MOCK_PATIENTS) {
    const patient = {
      _id: nextId('pat'),
      ...p
    };
    memory.patients.push(patient);

    const obsList = MOCK_OBSERVATIONS_BY_CODE[p.patientCode] || [];
    let latestObs = null;
    for (const obsData of obsList) {
      const obs = {
        _id: nextId('obs'),
        patientId: patient._id,
        ...obsData
      };
      memory.observations.push(obs);
      if (!latestObs || new Date(obs.recordedAt) > new Date(latestObs.recordedAt)) {
        latestObs = obs;
      }
    }

    if (latestObs) {
      const summary = evaluateObservation(latestObs);
      for (const flag of summary.flags) {
        memory.alerts.push({
          _id: nextId('alt'),
          patientId: patient._id,
          type: flag.type,
          severity: flag.severity,
          title: flag.title,
          rationale: flag.rationale,
          status: 'open',
          createdAt: latestObs.recordedAt,
          acknowledgedBy: '',
          acknowledgedAt: null,
          actionNote: ''
        });
      }
    }
  }
}

async function seedMongoDatabase({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Alert.deleteMany({});
    await Observation.deleteMany({});
    await Patient.deleteMany({});
  }

  for (const patientData of MOCK_PATIENTS) {
    const patient = await Patient.create(patientData);
    const obsList = MOCK_OBSERVATIONS_BY_CODE[patientData.patientCode] || [];

    let latestObs = null;
    for (const obsData of obsList) {
      const obs = await Observation.create({
        patientId: patient._id,
        ...obsData
      });
      if (!latestObs || obs.recordedAt > latestObs.recordedAt) {
        latestObs = obs;
      }
    }

    if (latestObs) {
      const summary = evaluateObservation(latestObs);
      for (const flag of summary.flags) {
        await Alert.create({
          patientId: patient._id,
          type: flag.type,
          severity: flag.severity,
          title: flag.title,
          rationale: flag.rationale,
          status: 'open',
          createdAt: latestObs.recordedAt
        });
      }
    }
  }
}

export async function connectStore(mongoUri) {
  initMockMemory();

  if (!mongoUri) {
    dataMode = 'mock-memory';
    return dataMode;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 2500
    });
    dataMode = 'mongodb';
    const existingCount = await Patient.countDocuments();
    if (existingCount === 0) {
      console.log('[SurgiWatch] MongoDB connected with empty database; seeding fictional demo records...');
      await seedMongoDatabase({ clearExisting: false });
    }
    return dataMode;
  } catch (err) {
    console.warn(`[SurgiWatch] MongoDB unavailable (${err.message}). Running in mock-memory mode.`);
    dataMode = 'mock-memory';
    return dataMode;
  }
}

export function getDataMode() {
  return dataMode;
}

function serialize(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  obj._id = String(obj._id);
  if (obj.patientId) obj.patientId = String(obj.patientId);
  return obj;
}

function enrichAlert(alert, patientMap) {
  const p = patientMap.get(String(alert.patientId));
  return {
    ...alert,
    patientName: p?.name || 'Unknown patient',
    patientCode: p?.patientCode || 'N/A',
    ward: p?.ward || 'N/A',
    bed: p?.bed || 'N/A'
  };
}

export async function getPatients() {
  if (dataMode === 'mongodb') {
    const docs = await Patient.find().sort({ ward: 1, bed: 1 }).lean();
    return docs.map(serialize);
  }
  return [...memory.patients].sort((a, b) => a.ward.localeCompare(b.ward) || a.bed.localeCompare(b.bed));
}

export async function getPatientDetail(id) {
  if (dataMode === 'mongodb') {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const patientDoc = await Patient.findById(id).lean();
    if (!patientDoc) return null;
    const obsDocs = await Observation.find({ patientId: id }).sort({ recordedAt: -1 }).lean();
    const patient = serialize(patientDoc);
    const observations = obsDocs.map(serialize);
    const riskSummary = evaluateObservation(observations[0] || null);
    return { patient, observations, riskSummary };
  }

  const patient = memory.patients.find((p) => p._id === id);
  if (!patient) return null;
  const observations = memory.observations
    .filter((o) => o.patientId === id)
    .sort((a, b) => new Date(b.recordedAt) - new Date(a.recordedAt));
  const riskSummary = evaluateObservation(observations[0] || null);
  return { patient, observations, riskSummary };
}

export async function getAlerts() {
  const patients = await getPatients();
  const patientMap = new Map(patients.map((p) => [p._id, p]));

  if (dataMode === 'mongodb') {
    const docs = await Alert.find().sort({ createdAt: -1 }).lean();
    return docs.map((d) => enrichAlert(serialize(d), patientMap));
  }

  return [...memory.alerts]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .map((a) => enrichAlert(a, patientMap));
}

export async function getDashboard() {
  const patients = await getPatients();
  const patientMap = new Map(patients.map((p) => [p._id, p]));

  let allObservations;
  let allAlerts;

  if (dataMode === 'mongodb') {
    allObservations = (await Observation.find().sort({ recordedAt: -1 }).lean()).map(serialize);
    allAlerts = (await Alert.find().sort({ createdAt: -1 }).lean()).map(serialize);
  } else {
    allObservations = [...memory.observations].sort(
      (a, b) => new Date(b.recordedAt) - new Date(a.recordedAt)
    );
    allAlerts = [...memory.alerts].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const latestObsByPatient = new Map();
  for (const obs of allObservations) {
    if (!latestObsByPatient.has(obs.patientId)) {
      latestObsByPatient.set(obs.patientId, obs);
    }
  }

  let highRiskCount = 0;
  let mediumRiskCount = 0;
  let lowRiskCount = 0;

  const patientRows = patients
    .map((p) => {
      const latestObservation = latestObsByPatient.get(p._id) || null;
      const riskSummary = evaluateObservation(latestObservation);
      if (riskSummary.riskLevel === 'High') {
        highRiskCount += 1;
      } else if (riskSummary.riskLevel === 'Medium') {
        mediumRiskCount += 1;
      } else if (riskSummary.riskLevel === 'Low') {
        lowRiskCount += 1;
      }
      return {
        ...p,
        latestObservation,
        riskSummary
      };
    })
    .sort((a, b) => a.riskSummary.priorityRank - b.riskSummary.priorityRank);

  const enrichedAlerts = allAlerts.map((a) => enrichAlert(a, patientMap));
  const openAlerts = enrichedAlerts.filter((a) => a.status === 'open').length;

  return {
    summary: {
      totalPatients: patients.length,
      criticalFlags: highRiskCount,
      reviewNeeded: highRiskCount + mediumRiskCount,
      highRiskCount,
      mediumRiskCount,
      lowRiskCount,
      openAlerts
    },
    patients: patientRows,
    alerts: enrichedAlerts,
    mode: dataMode,
    simulationOnly: true,
    disclaimer: SIMULATION_DISCLAIMER
  };
}

export async function addObservation(patientId, payload) {
  const now = new Date();
  const riskSummary = evaluateObservation({ ...payload, recordedAt: now.toISOString() });

  if (dataMode === 'mongodb') {
    if (!mongoose.Types.ObjectId.isValid(patientId)) return null;
    const exists = await Patient.exists({ _id: patientId });
    if (!exists) return null;

    const obsDoc = await Observation.create({
      patientId,
      recordedAt: now,
      ...payload
    });

    const alertDocs = [];
    for (const flag of riskSummary.flags) {
      const created = await Alert.create({
        patientId,
        type: flag.type,
        severity: flag.severity,
        title: flag.title,
        rationale: flag.rationale,
        status: 'open',
        createdAt: now
      });
      alertDocs.push(serialize(created));
    }

    return {
      observation: serialize(obsDoc),
      alerts: alertDocs,
      riskSummary
    };
  }

  const patient = memory.patients.find((p) => p._id === patientId);
  if (!patient) return null;

  const observation = {
    _id: nextId('obs'),
    patientId,
    recordedAt: now.toISOString(),
    ...payload
  };
  memory.observations.push(observation);

  const createdAlerts = [];
  for (const flag of riskSummary.flags) {
    const alert = {
      _id: nextId('alt'),
      patientId,
      type: flag.type,
      severity: flag.severity,
      title: flag.title,
      rationale: flag.rationale,
      status: 'open',
      createdAt: now.toISOString(),
      acknowledgedBy: '',
      acknowledgedAt: null,
      actionNote: ''
    };
    memory.alerts.push(alert);
    createdAlerts.push(alert);
  }

  return {
    observation,
    alerts: createdAlerts,
    riskSummary
  };
}

export async function acknowledgeAlert(alertId, { acknowledgedBy, actionNote }) {
  const now = new Date();

  if (dataMode === 'mongodb') {
    if (!mongoose.Types.ObjectId.isValid(alertId)) return null;
    const updated = await Alert.findByIdAndUpdate(
      alertId,
      {
        status: 'acknowledged',
        acknowledgedBy,
        acknowledgedAt: now,
        actionNote: actionNote || ''
      },
      { new: true }
    ).lean();
    return serialize(updated);
  }

  const alert = memory.alerts.find((a) => a._id === alertId);
  if (!alert) return null;

  alert.status = 'acknowledged';
  alert.acknowledgedBy = acknowledgedBy;
  alert.acknowledgedAt = now.toISOString();
  alert.actionNote = actionNote || '';
  return { ...alert };
}

const SIMULATION_SCENARIOS = [
  {
    label: 'Routine post-op baseline',
    payload: {
      recordedBy: 'Mock Simulator (Demo)',
      temperature: 36.9,
      heartRate: 76,
      respiratoryRate: 16,
      systolicBP: 122,
      diastolicBP: 76,
      spo2: 98,
      painScore: 2,
      woundRedness: false,
      woundDischarge: false,
      woundWarmth: false,
      calfPain: false,
      unilateralLegSwelling: false,
      breathlessness: false,
      chestPain: false,
      abdominalPain: false,
      abdominalDistension: false,
      bowelStatus: 'Passing',
      notes: 'Simulated routine round — observations within illustrative demo range.'
    }
  },
  {
    label: 'Surgical-site fever & redness',
    payload: {
      recordedBy: 'Mock Simulator (Demo)',
      temperature: 38.4,
      heartRate: 98,
      respiratoryRate: 19,
      systolicBP: 118,
      diastolicBP: 74,
      spo2: 97,
      painScore: 5,
      woundRedness: true,
      woundDischarge: true,
      woundWarmth: true,
      calfPain: false,
      unilateralLegSwelling: false,
      breathlessness: false,
      chestPain: false,
      abdominalPain: false,
      abdominalDistension: false,
      bowelStatus: 'Passing',
      notes: 'Simulated surgical-site change scenario: elevated temperature and wound erythema.'
    }
  },
  {
    label: 'Respiratory / SpO₂ drop',
    payload: {
      recordedBy: 'Mock Simulator (Demo)',
      temperature: 37.2,
      heartRate: 116,
      respiratoryRate: 25,
      systolicBP: 112,
      diastolicBP: 70,
      spo2: 89,
      painScore: 6,
      woundRedness: false,
      woundDischarge: false,
      woundWarmth: false,
      calfPain: false,
      unilateralLegSwelling: false,
      breathlessness: true,
      chestPain: false,
      abdominalPain: false,
      abdominalDistension: false,
      bowelStatus: 'Passing',
      notes: 'Simulated acute respiratory warning pattern: breathlessness and low SpO₂.'
    }
  },
  {
    label: 'Unilateral leg symptoms',
    payload: {
      recordedBy: 'Mock Simulator (Demo)',
      temperature: 37.1,
      heartRate: 88,
      respiratoryRate: 18,
      systolicBP: 126,
      diastolicBP: 80,
      spo2: 97,
      painScore: 5,
      woundRedness: false,
      woundDischarge: false,
      woundWarmth: false,
      calfPain: true,
      unilateralLegSwelling: true,
      breathlessness: false,
      chestPain: false,
      abdominalPain: false,
      abdominalDistension: false,
      bowelStatus: 'Passing',
      notes: 'Simulated unilateral calf pain with leg swelling.'
    }
  },
  {
    label: 'Abdominal warning signs',
    payload: {
      recordedBy: 'Mock Simulator (Demo)',
      temperature: 37.5,
      heartRate: 102,
      respiratoryRate: 20,
      systolicBP: 114,
      diastolicBP: 72,
      spo2: 96,
      painScore: 7,
      woundRedness: false,
      woundDischarge: false,
      woundWarmth: false,
      calfPain: false,
      unilateralLegSwelling: false,
      breathlessness: false,
      chestPain: false,
      abdominalPain: true,
      abdominalDistension: true,
      bowelStatus: 'Not passing',
      notes: 'Simulated abdominal pain, distension, and bowel status "Not passing".'
    }
  }
];

let simulationCursor = 0;

export async function simulateMockObservation() {
  const patients = await getPatients();
  if (patients.length === 0) return null;

  const patient = patients[simulationCursor % patients.length];
  const scenario = SIMULATION_SCENARIOS[simulationCursor % SIMULATION_SCENARIOS.length];
  simulationCursor += 1;

  const result = await addObservation(patient._id, scenario.payload);
  return {
    patient,
    scenarioLabel: scenario.label,
    ...result
  };
}

export async function createPatient(payload) {
  if (dataMode === 'mongodb') {
    const existing = await Patient.findOne({ patientCode: payload.patientCode }).lean();
    if (existing) {
      const err = new Error(`Patient code "${payload.patientCode}" already exists.`);
      err.statusCode = 409;
      throw err;
    }
    const created = await Patient.create(payload);
    return serialize(created);
  }

  if (memory.patients.some((p) => p.patientCode === payload.patientCode)) {
    const err = new Error(`Patient code "${payload.patientCode}" already exists.`);
    err.statusCode = 409;
    throw err;
  }
  const patient = {
    _id: nextId('pat'),
    ...payload
  };
  memory.patients.push(patient);
  return patient;
}

export async function resetDemoData() {
  simulationCursor = 0;
  if (dataMode === 'mongodb') {
    await seedMongoDatabase({ clearExisting: true });
  } else {
    initMockMemory();
  }
  return getDashboard();
}



