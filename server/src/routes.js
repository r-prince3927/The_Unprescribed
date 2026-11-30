import express from 'express';
import { BOWEL_STATUS_VALUES } from './models/Observation.js';
import { SIMULATION_DISCLAIMER } from './services/riskEngine.js';
import { predictWithPython } from './services/mlService.js';
import {
  acknowledgeAlert,
  addObservation,
  createPatient,
  getAlerts,
  getDashboard,
  getDataMode,
  getPatientDetail,
  getPatients,
  resetDemoData,
  simulateMockObservation
} from './store.js';

const router = express.Router();

const NUMERIC_BOUNDS = {
  temperature: { min: 30, max: 45, label: 'Temperature (°C)' },
  heartRate: { min: 20, max: 250, label: 'Heart rate (bpm)' },
  respiratoryRate: { min: 4, max: 60, label: 'Respiratory rate (breaths/min)' },
  systolicBP: { min: 40, max: 280, label: 'Systolic BP (mmHg)' },
  diastolicBP: { min: 20, max: 180, label: 'Diastolic BP (mmHg)' },
  spo2: { min: 40, max: 100, label: 'SpO₂ (%)' },
  painScore: { min: 0, max: 10, label: 'Pain score (0–10)' }
};

const BOOLEAN_FIELDS = [
  'woundRedness',
  'woundDischarge',
  'woundWarmth',
  'calfPain',
  'unilateralLegSwelling',
  'breathlessness',
  'chestPain',
  'abdominalPain',
  'abdominalDistension'
];

const ALLOWED_OBSERVATION_KEYS = new Set([
  'recordedBy',
  ...Object.keys(NUMERIC_BOUNDS),
  ...BOOLEAN_FIELDS,
  'bowelStatus',
  'notes'
]);

const ALLOWED_ACK_KEYS = new Set(['acknowledgedBy', 'actionNote']);

function validateObservationPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const unknownKeys = Object.keys(body).filter((k) => !ALLOWED_OBSERVATION_KEYS.has(k));
  if (unknownKeys.length > 0) {
    return { error: `Unknown observation properties: ${unknownKeys.join(', ')}` };
  }

  if (typeof body.recordedBy !== 'string' || body.recordedBy.trim().length === 0) {
    return { error: 'recordedBy is required and must be a non-empty string.' };
  }
  if (body.recordedBy.trim().length > 100) {
    return { error: 'recordedBy must be 100 characters or fewer.' };
  }

  const parsed = {
    recordedBy: body.recordedBy.trim()
  };

  for (const [field, rule] of Object.entries(NUMERIC_BOUNDS)) {
    const raw = body[field];
    if (raw === undefined || raw === null || raw === '') {
      return { error: `${rule.label} is required.` };
    }
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      return { error: `${rule.label} must be a finite number.` };
    }
    if (raw < rule.min || raw > rule.max) {
      return { error: `${rule.label} must be between ${rule.min} and ${rule.max}.` };
    }
    parsed[field] = raw;
  }

  if (parsed.diastolicBP > parsed.systolicBP) {
    return { error: 'Diastolic BP cannot exceed Systolic BP.' };
  }

  for (const field of BOOLEAN_FIELDS) {
    if (body[field] === undefined) {
      parsed[field] = false;
    } else if (typeof body[field] !== 'boolean') {
      return { error: `${field} must be a boolean.` };
    } else {
      parsed[field] = body[field];
    }
  }

  if (typeof body.bowelStatus !== 'string' || !BOWEL_STATUS_VALUES.includes(body.bowelStatus)) {
    return { error: `bowelStatus must be one of: ${BOWEL_STATUS_VALUES.join(', ')}.` };
  }
  parsed.bowelStatus = body.bowelStatus;

  if (body.notes !== undefined) {
    if (typeof body.notes !== 'string') {
      return { error: 'notes must be a string.' };
    }
    if (body.notes.trim().length > 1000) {
      return { error: 'notes must be 1000 characters or fewer.' };
    }
    parsed.notes = body.notes.trim();
  } else {
    parsed.notes = '';
  }

  return { data: parsed };
}

function validateAcknowledgementPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const unknownKeys = Object.keys(body).filter((k) => !ALLOWED_ACK_KEYS.has(k));
  if (unknownKeys.length > 0) {
    return { error: `Unknown acknowledgement properties: ${unknownKeys.join(', ')}` };
  }

  if (typeof body.acknowledgedBy !== 'string' || body.acknowledgedBy.trim().length === 0) {
    return { error: 'acknowledgedBy is required and must be a non-empty string.' };
  }
  if (body.acknowledgedBy.trim().length > 100) {
    return { error: 'acknowledgedBy must be 100 characters or fewer.' };
  }

  let actionNote = '';
  if (body.actionNote !== undefined) {
    if (typeof body.actionNote !== 'string') {
      return { error: 'actionNote must be a string.' };
    }
    if (body.actionNote.trim().length > 500) {
      return { error: 'actionNote must be 500 characters or fewer.' };
    }
    actionNote = body.actionNote.trim();
  }

  return {
    data: {
      acknowledgedBy: body.acknowledgedBy.trim(),
      actionNote
    }
  };
}

router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    mode: getDataMode(),
    simulationOnly: true,
    label: 'Non-clinical educational prototype — fictional data only',
    disclaimer: SIMULATION_DISCLAIMER
  });
});

router.get('/dashboard', async (_req, res, next) => {
  try {
    const data = await getDashboard();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/patients', async (_req, res, next) => {
  try {
    const patients = await getPatients();
    res.status(200).json({ patients });
  } catch (err) {
    next(err);
  }
});

router.get('/patients/:id', async (req, res, next) => {
  try {
    const detail = await getPatientDetail(req.params.id);
    if (!detail) {
      return res.status(404).json({ error: 'Patient not found.' });
    }
    return res.status(200).json(detail);
  } catch (err) {
    return next(err);
  }
});

router.post('/patients/:id/observations', async (req, res, next) => {
  try {
    const { data, error } = validateObservationPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const result = await addObservation(req.params.id, data);
    if (!result) {
      return res.status(404).json({ error: 'Patient not found.' });
    }

    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
});

router.get('/alerts', async (_req, res, next) => {
  try {
    const alerts = await getAlerts();
    res.status(200).json({ alerts });
  } catch (err) {
    next(err);
  }
});

router.patch('/alerts/:id/acknowledge', async (req, res, next) => {
  try {
    const { data, error } = validateAcknowledgementPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const alert = await acknowledgeAlert(req.params.id, data);
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found.' });
    }

    return res.status(200).json({ alert });
  } catch (err) {
    return next(err);
  }
});

function validatePatientPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const requiredStrings = [
    ['patientCode', 40, 'Patient code'],
    ['name', 100, 'Patient name'],
    ['sex', 30, 'Sex'],
    ['ward', 40, 'Ward'],
    ['bed', 20, 'Bed'],
    ['procedure', 150, 'Procedure'],
    ['surgeon', 100, 'Surgeon']
  ];

  const parsed = {};
  for (const [key, maxLen, label] of requiredStrings) {
    if (typeof body[key] !== 'string' || body[key].trim().length === 0) {
      return { error: `${label} is required.` };
    }
    if (body[key].trim().length > maxLen) {
      return { error: `${label} must be ${maxLen} characters or fewer.` };
    }
    parsed[key] = body[key].trim();
  }

  const age = Number(body.age);
  if (!Number.isFinite(age) || age < 0 || age > 120) {
    return { error: 'Age must be between 0 and 120.' };
  }
  parsed.age = age;

  const postOpDay = Number(body.postOpDay ?? 0);
  if (!Number.isFinite(postOpDay) || postOpDay < 0 || postOpDay > 365) {
    return { error: 'Post-op day must be between 0 and 365.' };
  }
  parsed.postOpDay = postOpDay;

  const surgeryDate = body.surgeryDate ? new Date(body.surgeryDate) : new Date();
  if (Number.isNaN(surgeryDate.getTime())) {
    return { error: 'Invalid surgeryDate.' };
  }
  parsed.surgeryDate = surgeryDate.toISOString();

  parsed.allergies = Array.isArray(body.allergies)
    ? body.allergies.map((s) => String(s).trim()).filter(Boolean).slice(0, 10)
    : typeof body.allergies === 'string' && body.allergies.trim()
      ? body.allergies.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10)
      : ['None recorded'];

  parsed.history = Array.isArray(body.history)
    ? body.history.map((s) => String(s).trim()).filter(Boolean).slice(0, 10)
    : typeof body.history === 'string' && body.history.trim()
      ? body.history.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10)
      : ['None recorded'];

  parsed.status = 'Admitted';
  return { data: parsed };
}

router.post('/patients', async (req, res, next) => {
  try {
    const { data, error } = validatePatientPayload(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
    const patient = await createPatient(data);
    return res.status(201).json({ patient });
  } catch (err) {
    if (err.statusCode === 409) {
      return res.status(409).json({ error: err.message });
    }
    return next(err);
  }
});

router.post('/reset', async (_req, res, next) => {
  try {
    const dashboard = await resetDemoData();
    return res.status(200).json(dashboard);
  } catch (err) {
    return next(err);
  }
});

router.post('/predict', async (req, res, next) => {
  try {
    let obs = req.body?.observation || req.body;
    if (req.body?.patientId) {
      const detail = await getPatientDetail(req.body.patientId);
      if (!detail) {
        return res.status(404).json({ error: 'Patient not found.' });
      }
      if (!detail.observations.length) {
        return res.status(400).json({ error: 'Patient has no recorded observations to predict on.' });
      }
      obs = detail.observations[0];
    }

    const prediction = await predictWithPython(obs);
    return res.status(200).json(prediction);
  } catch (err) {
    return next(err);
  }
});

router.post('/simulate', async (_req, res, next) => {
  try {
    const result = await simulateMockObservation();
    if (!result) {
      return res.status(404).json({ error: 'No patients available to simulate.' });
    }
    return res.status(201).json(result);
  } catch (err) {
    return next(err);
  }
});

export default router;

