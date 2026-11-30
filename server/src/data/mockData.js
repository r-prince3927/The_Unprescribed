// Clearly fictional demonstration patient records and mock observations for SurgiWatch.
// No real patient data is represented.

const now = Date.now();
const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

export const MOCK_PATIENTS = [
  {
    patientCode: 'DEMO-SW-101',
    name: 'Aarav Sen (Demo)',
    age: 58,
    sex: 'Male',
    ward: 'Surg-A',
    bed: 'A-04',
    procedure: 'Laparoscopic Cholecystectomy',
    surgeryDate: daysAgo(2),
    postOpDay: 2,
    surgeon: 'Dr. R. Nair (Mock)',
    allergies: ['Penicillin'],
    history: ['Mild hypertension (mock record)'],
    status: 'Admitted'
  },
  {
    patientCode: 'DEMO-SW-102',
    name: 'Meera Das (Demo)',
    age: 64,
    sex: 'Female',
    ward: 'Ortho-1',
    bed: 'O-11',
    procedure: 'Right Total Knee Replacement',
    surgeryDate: daysAgo(3),
    postOpDay: 3,
    surgeon: 'Dr. S. Kulkarni (Mock)',
    allergies: ['None recorded'],
    history: ['Osteoarthritis (mock record)'],
    status: 'Admitted'
  },
  {
    patientCode: 'DEMO-SW-103',
    name: 'Vikram Rao (Demo)',
    age: 49,
    sex: 'Male',
    ward: 'Surg-B',
    bed: 'B-02',
    procedure: 'Right Hemicolectomy',
    surgeryDate: daysAgo(4),
    postOpDay: 4,
    surgeon: 'Dr. A. Menon (Mock)',
    allergies: ['Sulfa drugs'],
    history: ['Type 2 diabetes (mock record)'],
    status: 'Admitted'
  },
  {
    patientCode: 'DEMO-SW-104',
    name: 'Ananya Verma (Demo)',
    age: 37,
    sex: 'Female',
    ward: 'Surg-A',
    bed: 'A-09',
    procedure: 'Open Appendectomy',
    surgeryDate: daysAgo(2),
    postOpDay: 2,
    surgeon: 'Dr. R. Nair (Mock)',
    allergies: ['None recorded'],
    history: ['No chronic conditions recorded'],
    status: 'Admitted'
  },
  {
    patientCode: 'DEMO-SW-105',
    name: 'Kiran Patel (Demo)',
    age: 52,
    sex: 'Male',
    ward: 'Surg-B',
    bed: 'B-07',
    procedure: 'Inguinal Hernia Repair',
    surgeryDate: daysAgo(1),
    postOpDay: 1,
    surgeon: 'Dr. P. Bose (Mock)',
    allergies: ['Latex (reported)'],
    history: ['Controlled asthma (mock record)'],
    status: 'Admitted'
  },
  {
    patientCode: 'DEMO-SW-106',
    name: 'Lakshmi Iyer (Demo)',
    age: 45,
    sex: 'Female',
    ward: 'Surg-A',
    bed: 'A-12',
    procedure: 'Laparoscopic Hysterectomy',
    surgeryDate: daysAgo(0),
    postOpDay: 0,
    surgeon: 'Dr. M. Roy (Mock)',
    allergies: ['None recorded'],
    history: ['Newly transferred from recovery (mock record)'],
    status: 'Admitted'
  }
];

// Keyed by patientCode for easy seeding in both mock-memory and MongoDB modes.
export const MOCK_OBSERVATIONS_BY_CODE = {
  'DEMO-SW-101': [
    {
      recordedAt: hoursAgo(8),
      recordedBy: 'Nurse P. Sharma (Demo)',
      temperature: 37.0,
      heartRate: 82,
      respiratoryRate: 17,
      systolicBP: 126,
      diastolicBP: 78,
      spo2: 97,
      painScore: 3,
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
      notes: 'Baseline post-op round (mock data).'
    },
    {
      recordedAt: hoursAgo(1.5),
      recordedBy: 'Nurse P. Sharma (Demo)',
      temperature: 37.3,
      heartRate: 114,
      respiratoryRate: 24,
      systolicBP: 118,
      diastolicBP: 74,
      spo2: 90,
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
      notes: 'Mock scenario: new breathlessness and lower SpO₂ noted during evening round.'
    }
  ],
  'DEMO-SW-102': [
    {
      recordedAt: hoursAgo(6),
      recordedBy: 'Nurse K. Jena (Demo)',
      temperature: 36.9,
      heartRate: 78,
      respiratoryRate: 16,
      systolicBP: 132,
      diastolicBP: 80,
      spo2: 98,
      painScore: 4,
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
      notes: 'Comfortable after physiotherapy (mock data).'
    },
    {
      recordedAt: hoursAgo(2),
      recordedBy: 'Nurse K. Jena (Demo)',
      temperature: 37.1,
      heartRate: 86,
      respiratoryRate: 18,
      systolicBP: 128,
      diastolicBP: 78,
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
      notes: 'Mock scenario: right calf tenderness and unilateral swelling documented.'
    }
  ],
  'DEMO-SW-103': [
    {
      recordedAt: hoursAgo(3),
      recordedBy: 'Nurse R. Behera (Demo)',
      temperature: 37.4,
      heartRate: 96,
      respiratoryRate: 19,
      systolicBP: 116,
      diastolicBP: 72,
      spo2: 96,
      painScore: 6,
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
      notes: 'Mock scenario: abdominal discomfort, distension, and no flatus passed.'
    }
  ],
  'DEMO-SW-104': [
    {
      recordedAt: hoursAgo(4),
      recordedBy: 'Nurse P. Sharma (Demo)',
      temperature: 38.3,
      heartRate: 98,
      respiratoryRate: 18,
      systolicBP: 122,
      diastolicBP: 76,
      spo2: 98,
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
      notes: 'Mock scenario: low-grade fever with localized incision redness and warmth.'
    }
  ],
  'DEMO-SW-105': [
    {
      recordedAt: hoursAgo(5),
      recordedBy: 'Nurse R. Behera (Demo)',
      temperature: 36.8,
      heartRate: 74,
      respiratoryRate: 15,
      systolicBP: 124,
      diastolicBP: 78,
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
      notes: 'Mock scenario: routine observations within illustrative demo range.'
    }
  ]
  // DEMO-SW-106 intentionally has no observations yet to demonstrate 'No data' state.
};

