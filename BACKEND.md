# SurgiWatch — Backend Specification & Implementation Guide

## 1. Purpose

Build the REST API and data layer for **SurgiWatch**, a post-operative monitoring and nursing decision-support prototype for TX-HLT-03.

The backend stores fictional patient records and observations, evaluates transparent educational rules, and returns flags for human review.

**Clinical safety:** The included rules are illustrative software logic only. They are not clinically validated, do not diagnose SSI, DVT, PE or anastomotic leak, and must not be used to make real patient-care decisions. Real deployment requires qualified clinical governance, validation, privacy/security review and approval of all protocols.

## 2. Technology

- Node.js 20+
- Express 4
- JavaScript ES6 modules
- MongoDB
- Mongoose
- dotenv
- cors
- nodemon for development

The MVP may run in in-memory mock-data mode when MongoDB is unavailable. In-memory mode is for demonstrations only; data is lost when the server restarts.

## 3. Backend architecture

```text
server/
├── .env.example
├── package.json
└── src/
    ├── index.js
    ├── routes.js
    ├── store.js
    ├── data/
    │   └── mockData.js
    ├── models/
    │   ├── Patient.js
    │   ├── Observation.js
    │   └── Alert.js
    ├── services/
    │   └── riskEngine.js
    └── seed.js
```

Responsibilities:

- `index.js`: Express setup, middleware, database connection and server startup.
- `routes.js`: REST endpoints and request orchestration.
- `store.js`: database and mock-memory data access.
- `models/`: Mongoose schemas.
- `mockData.js`: fictional seed records.
- `riskEngine.js`: transparent demo-only flag rules.
- `seed.js`: reset and populate MongoDB with fictional patients and observations.

## 4. Data models

### Patient

Fields:

| Field | Type |
|---|---|
| patientCode | String, unique |
| name | String |
| age | Number |
| sex | String |
| ward | String |
| bed | String |
| procedure | String |
| surgeryDate | Date |
| postOpDay | Number |
| surgeon | String |
| allergies | Array of strings |
| history | Array of strings |
| status | String |

### Observation

Fields:

| Field | Type |
|---|---|
| patientId | ObjectId reference to Patient |
| recordedAt | Date |
| recordedBy | String |
| temperature | Number |
| heartRate | Number |
| respiratoryRate | Number |
| systolicBP | Number |
| diastolicBP | Number |
| spo2 | Number |
| painScore | Number |
| woundRedness | Boolean |
| woundDischarge | Boolean |
| woundWarmth | Boolean |
| calfPain | Boolean |
| unilateralLegSwelling | Boolean |
| breathlessness | Boolean |
| chestPain | Boolean |
| abdominalPain | Boolean |
| abdominalDistension | Boolean |
| bowelStatus | String |
| notes | String |

### Alert

Fields:

| Field | Type |
|---|---|
| patientId | ObjectId reference to Patient |
| type | String |
| severity | String |
| title | String |
| rationale | String |
| status | String |
| createdAt | Date |
| acknowledgedBy | String |
| acknowledgedAt | Date |
| actionNote | String |

For production, add immutable audit events rather than relying only on mutable alert fields.

## 5. Demo rule engine

File: `src/services/riskEngine.js`

The MVP evaluates the latest submitted observation using transparent rules. It creates flags for human review.

### Illustrative rule groups

1. **Possible acute respiratory/cardiopulmonary warning pattern**
   - Chest pain, breathlessness or SpO₂ below the illustrative demo threshold.
   - The UI must instruct staff to use the hospital emergency response pathway immediately for emergency symptoms.

2. **Surgical-site changes**
   - Fever and/or wound redness, warmth or discharge.

3. **Unilateral leg symptoms**
   - Calf pain together with unilateral swelling.

4. **Abdominal warning signs**
   - Abdominal pain, distension and a recorded bowel status of “Not passing”.

5. **Abnormal observation pattern**
   - Illustrative heart rate, respiratory rate or systolic blood pressure thresholds.

These rules are not a validated score. They do not estimate the probability of a complication. A negative result does not rule out disease, and a positive result does not confirm it.

Do not market the rules as AI prediction. If a machine-learning model is developed later, it needs a properly governed dataset, external validation, bias assessment, calibration, monitoring and clinical approval.

## 6. REST API

Base path: `/api`

### Health

`GET /api/health`

Returns server status, selected data mode and simulation-only label.

### Dashboard

`GET /api/dashboard`

Returns:

- Total patient count
- Critical demo flags count
- Review-needed count
- Open alert count
- Patients with latest observations and demo risk summaries
- Alert list

### Patients

`GET /api/patients`

Returns patient records.

`GET /api/patients/:id`

Returns:

- Patient record
- Observation history, newest first
- Latest demo risk summary

### Observations

`POST /api/patients/:id/observations`

Example request:

```json
{
  "recordedBy": "Demo nurse",
  "temperature": 37.2,
  "heartRate": 88,
  "respiratoryRate": 18,
  "systolicBP": 128,
  "diastolicBP": 82,
  "spo2": 97,
  "painScore": 3,
  "woundRedness": false,
  "woundDischarge": false,
  "woundWarmth": false,
  "calfPain": false,
  "unilateralLegSwelling": false,
  "breathlessness": false,
  "chestPain": false,
  "abdominalPain": false,
  "abdominalDistension": false,
  "bowelStatus": "Passing",
  "notes": "Fictional demonstration observation"
}
```

Expected behaviour:

1. Verify that the patient exists.
2. Validate every field and reject invalid values.
3. Save the observation.
4. Evaluate the demo rules.
5. Save generated alerts.
6. Return the observation and generated alerts.

### Alerts

`GET /api/alerts`

Returns alerts newest first.

`PATCH /api/alerts/:id/acknowledge`

Example request:

```json
{
  "acknowledgedBy": "Demo nurse",
  "actionNote": "Reviewed; escalation documented in simulation."
}
```

Acknowledgement means the alert was reviewed. It does not mean the patient is clinically safe or that the issue is resolved.

## 7. Validation and error handling

Add server-side validation before production or real-world testing.

Validate:

- Required observations are present.
- Numeric values are finite and within sensible technical bounds.
- Boolean fields are actual booleans.
- Bowel status belongs to an allowed enum.
- Patient and alert IDs are valid.
- Text fields have maximum lengths.
- Unknown request properties are rejected or safely ignored.

Use consistent HTTP responses:

- `200`: successful read/update
- `201`: successful creation
- `400`: invalid request
- `404`: patient or alert not found
- `500`: unexpected server error

Never return stack traces, credentials or internal database details to clients.

## 8. Environment configuration

Create `server/.env` from `.env.example`:

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/surgiwatch
CLIENT_ORIGIN=http://localhost:5173
```

Never commit `.env` to Git. Use environment-specific secrets management for deployment.

## 9. Run and seed

From the repository root:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

The server starts at `http://localhost:4000`.

For MongoDB seed data:

```bash
npm run seed
```

The seed script deletes existing SurgiWatch patient and observation records in the configured database before inserting fictional demo records. Use only a dedicated demo database.

## 10. Production requirements not included in this MVP

Before any real patient or hospital use, implement and review:

- Authentication and secure session/token handling
- Role-based access control
- Nurse, doctor and administrator permissions
- Encryption in transit and at rest
- Audit trail for reads, writes, edits and acknowledgements
- Consent, retention and deletion policies
- Input validation and rate limiting
- Secure CORS and security headers
- Backups and disaster recovery
- Monitoring and incident response
- Hospital-approved escalation workflows
- Clinical validation and governance
- Applicable Indian healthcare privacy, security and medical-device regulatory requirements
- Integration testing with hospital systems, only after authorization

Do not store identifiable real patient information in the hackathon/demo environment.

## 11. Acceptance checklist

- [ ] Server starts with MongoDB.
- [ ] Server starts in mock-memory mode if MongoDB is unavailable.
- [ ] Health endpoint identifies the active data mode.
- [ ] Dashboard returns patients, metrics and alerts.
- [ ] Patient detail returns chronological observations.
- [ ] Observation endpoint validates and stores data.
- [ ] Demo rule engine creates transparent flags.
- [ ] Alert acknowledgement updates the alert.
- [ ] Unknown patients and alerts return 404.
- [ ] Invalid payloads return 400 after validation is implemented.
- [ ] Secrets are kept outside source control.
- [ ] All demo records are clearly fictional.
- [ ] Clinical safety disclaimer is retained.
