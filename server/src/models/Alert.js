import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true
    },
    type: { type: String, required: true, trim: true },
    severity: {
      type: String,
      enum: ['critical', 'warning', 'info'],
      required: true
    },
    title: { type: String, required: true, trim: true },
    rationale: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['open', 'acknowledged'],
      default: 'open'
    },
    createdAt: { type: Date, default: Date.now, index: true },
    acknowledgedBy: { type: String, default: '', trim: true, maxlength: 100 },
    acknowledgedAt: { type: Date, default: null },
    actionNote: { type: String, default: '', trim: true, maxlength: 500 }
  },
  { timestamps: true }
);

export const Alert = mongoose.model('Alert', alertSchema);

