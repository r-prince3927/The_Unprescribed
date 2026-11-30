import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema(
  {
    patientCode: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true },
    sex: { type: String, required: true, trim: true },
    ward: { type: String, required: true, trim: true },
    bed: { type: String, required: true, trim: true },
    procedure: { type: String, required: true, trim: true },
    surgeryDate: { type: Date, required: true },
    postOpDay: { type: Number, required: true },
    surgeon: { type: String, required: true, trim: true },
    allergies: { type: [String], default: [] },
    history: { type: [String], default: [] },
    status: { type: String, default: 'Admitted', trim: true }
  },
  { timestamps: true }
);

export const Patient = mongoose.model('Patient', patientSchema);

