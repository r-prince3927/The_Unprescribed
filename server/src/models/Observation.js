import mongoose from 'mongoose';

export const BOWEL_STATUS_VALUES = ['Passing', 'Reduced', 'Not passing'];

const observationSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true
    },
    recordedAt: { type: Date, default: Date.now, index: true },
    recordedBy: { type: String, required: true, trim: true, maxlength: 100 },
    temperature: { type: Number, required: true },
    heartRate: { type: Number, required: true },
    respiratoryRate: { type: Number, required: true },
    systolicBP: { type: Number, required: true },
    diastolicBP: { type: Number, required: true },
    spo2: { type: Number, required: true },
    painScore: { type: Number, required: true },
    woundRedness: { type: Boolean, default: false },
    woundDischarge: { type: Boolean, default: false },
    woundWarmth: { type: Boolean, default: false },
    calfPain: { type: Boolean, default: false },
    unilateralLegSwelling: { type: Boolean, default: false },
    breathlessness: { type: Boolean, default: false },
    chestPain: { type: Boolean, default: false },
    abdominalPain: { type: Boolean, default: false },
    abdominalDistension: { type: Boolean, default: false },
    bowelStatus: {
      type: String,
      enum: BOWEL_STATUS_VALUES,
      required: true
    },
    notes: { type: String, default: '', trim: true, maxlength: 1000 }
  },
  { timestamps: true }
);

export const Observation = mongoose.model('Observation', observationSchema);

