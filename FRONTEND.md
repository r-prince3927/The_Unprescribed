# SurgiWatch — Frontend Specification & Implementation Guide

## 1. Purpose

Build the frontend for **SurgiWatch**, a post-operative patient monitoring and nursing decision-support prototype for TX-HLT-03.

The frontend is a ward-facing application for nurses and authorized clinical staff. It presents fictional patient records, latest observations, transparent rule-generated flags, patient history, and nursing documentation workflows.

**Clinical safety:** This is an educational prototype, not a diagnostic system or validated medical device. Do not present risk flags as diagnoses, treatment recommendations, or proof that a complication is present. Critical symptoms must be escalated using the hospital's established emergency pathway without waiting for the application.

## 2. Technology

- React 18
- Vite
- JavaScript ES6 modules
- CSS (responsive layout)
- `lucide-react` for icons
- Fetch API for REST communication

No TypeScript is required for this version.

## 3. Application layout

### Main shell

- Fixed left sidebar on desktop; compact brand header on mobile.
- Main content area with page title and environment indicator.
- White, slate and restrained teal colour palette.
- Use clear spacing, readable typography and compact clinical data presentation.
- Avoid decorative gradients, excessive cards, oversized typography and playful styling.

### Sidebar navigation

1. Ward overview
2. Patients
3. Alert centre

The active navigation item must be visually distinguishable. Navigation can scroll to dashboard sections in the MVP.

### Ward overview

Display four summary metrics:

- Patients in ward
- Urgent flags
- Patients needing review
- Open alerts

Below the metrics, show a patient monitoring table.

### Patient table

Columns:

- Patient name and patient code
- Ward and bed
- Procedure and surgeon
- Post-operative day
- Latest temperature, heart rate and SpO₂
- Review status
- Open-details action

Provide search by patient name, patient code or ward.

Review labels:

- `Critical`: emergency symptom pattern or critical demo flag
- `Review`: one or more non-critical demo flags
- `Routine`: no current demo flags
- `No data`: no observation available

These are prototype display categories only. Never imply that `Routine` guarantees safety.

### Alert centre

Each alert should show:

- Alert title
- Alert category
- Patient reference
- Timestamp
- Rationale explaining which observations triggered the flag
- Current status
- Acknowledge action, where applicable

Acknowledgement records that a staff member reviewed the alert; it must not imply that the clinical issue is resolved.

### Patient detail drawer

Open when a patient row is selected.

Show:

- Patient identity and code
- Ward and bed
- Procedure, surgery date and post-operative day
- Age and sex (mock values)
- Allergies and relevant history
- Latest observations
- Observation history/timeline
- Add-observations action
- Safety reminder

### Observation entry modal

Capture the following numeric measurements:

| Field | Input |
|---|---|
| Temperature | °C |
| Heart rate | beats/min |
| Respiratory rate | breaths/min |
| Systolic BP | mmHg |
| Diastolic BP | mmHg |
| SpO₂ | % |
| Pain score | 0–10 |

Capture assessment findings as checkboxes:

- Wound redness
- Wound discharge
- Wound warmth
- Calf pain
- Unilateral leg swelling
- Breathlessness
- Chest pain
- Abdominal pain
- Abdominal distension

Also capture:

- Bowel status
- Recorded-by label
- Nursing notes

Validate required numeric fields and sensible input ranges at the UI level. Backend validation is still mandatory.

Before saving, show a prominent safety notice: emergency symptoms require immediate use of the hospital emergency pathway; staff must not wait for the application.

## 4. Frontend file structure

```text
client/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── api.js
    └── styles.css
```

### `main.jsx`

- Import React and `createRoot`.
- Import `App.jsx` and global stylesheet.
- Mount the app inside `#root`.

### `api.js`

Centralize API communication.

Expected methods:

```js
api.dashboard()
api.patients()
api.patient(id)
api.addObservation(id, observation)
api.acknowledge(alertId, acknowledgement)
```

Use `VITE_API_URL` when configured; otherwise default to `http://localhost:4000/api`.

Handle non-2xx responses and surface useful errors in the interface.

### `App.jsx`

Own the main application state:

- Dashboard data
- Loading state
- Error state
- Search query
- Selected patient
- Observation modal visibility
- Submission state

Required behaviours:

1. Load dashboard data on initial render.
2. Refresh data periodically (30 seconds in demo mode) and provide a manual refresh button.
3. Search patients client-side.
4. Load patient detail when a row is selected.
5. Submit an observation to the API.
6. Refresh dashboard and patient detail after a successful submission.
7. Acknowledge an alert and refresh the dashboard.
8. Show loading, empty and error states.

Do not silently swallow API errors.

### `styles.css`

Provide:

- Desktop sidebar and dashboard layout
- Responsive mobile layout
- Patient table horizontal overflow when necessary
- Patient detail drawer
- Observation modal
- Status and severity styles
- Accessible focus states
- Sufficient contrast and legible small text

## 5. API integration contract

Base URL:

```text
http://localhost:4000/api
```

### `GET /dashboard`

Returns summary metrics, patient rows with latest observation and computed demo risk summary, plus alerts.

### `GET /patients`

Returns all patient records.

### `GET /patients/:id`

Returns one patient, their observations and latest demo risk summary.

### `POST /patients/:id/observations`

Submits a nursing observation. The API returns the saved observation and any generated demo alerts.

### `PATCH /alerts/:id/acknowledge`

Acknowledges an alert and records the staff label, timestamp and action note.

## 6. UI quality requirements

- Use semantic buttons and form labels.
- Every icon-only button must have an accessible name/title.
- Do not use colour as the only indication of status; include text labels.
- Keep clinical values and units visible.
- Display timestamps in a readable local format.
- Distinguish missing data from normal data.
- Prevent double submission while a request is in progress.
- Confirm destructive actions if added later.
- Never expose secrets or database credentials in frontend code.

## 7. Future frontend enhancements

- Role-aware nurse/doctor views
- Shift handover screen
- Observation trend charts
- Alert filters by ward, severity, category and status
- Escalation contact log
- Printable nursing observation summary
- Offline draft capture with safe synchronization
- Localization for English and Odia
- Accessible large-text mode

## 8. Acceptance checklist

- [ ] Dashboard loads from API.
- [ ] Patient search works.
- [ ] Patient detail drawer opens and closes.
- [ ] Observation form validates required fields.
- [ ] Observation submission updates the timeline and dashboard.
- [ ] Alerts show rationale and status.
- [ ] Acknowledgement updates alert status.
- [ ] Loading, error and empty states are present.
- [ ] Layout works on desktop, tablet and mobile.
- [ ] Simulation-only and emergency escalation notices remain visible.
