import 'dotenv/config';
import mongoose from 'mongoose';
import { Patient } from './models/Patient.js';
import { Observation } from './models/Observation.js';
import { Alert } from './models/Alert.js';
import { MOCK_PATIENTS, MOCK_OBSERVATIONS_BY_CODE } from './data/mockData.js';
import { evaluateObservation } from './services/riskEngine.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/surgiwatch';

async function seed() {
  console.log(`[SurgiWatch] Connecting to ${MONGODB_URI}...`);
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

  await Alert.deleteMany({});
  await Observation.deleteMany({});
  await Patient.deleteMany({});

  let obsCount = 0;
  let alertCount = 0;

  for (const patientData of MOCK_PATIENTS) {
    const patient = await Patient.create(patientData);
    const obsList = MOCK_OBSERVATIONS_BY_CODE[patientData.patientCode] || [];

    let latestObs = null;
    for (const obsData of obsList) {
      const obs = await Observation.create({
        patientId: patient._id,
        ...obsData
      });
      obsCount += 1;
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
        alertCount += 1;
      }
    }
  }

  console.log(
    `[SurgiWatch] Seeded ${MOCK_PATIENTS.length} fictional patients, ${obsCount} observations, and ${alertCount} demo alerts.`
  );
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[SurgiWatch] Seed failed:', err.message);
  process.exit(1);
});

