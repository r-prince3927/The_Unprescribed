# SurgiWatch

**SurgiWatch** is an educational post-surgical patient monitoring and nursing decision-support prototype using fictional patient records and mock clinical data.

> **Clinical Safety Notice:** SurgiWatch is a non-clinical demonstration prototype. It is not a medical device, diagnostic system, or replacement for clinical judgement. Critical symptoms (such as chest pain, severe breathlessness, collapse, or sudden acute deterioration) require immediate use of the hospital's established emergency escalation pathway without waiting for this application.

## Structure

- `server/` — Node.js 20 + Express 4 ES6 API, Mongoose models, dual-mode store (MongoDB or in-memory mock fallback), and transparent demo rule engine (`src/services/riskEngine.js`).
- `client/` — React 18 + Vite frontend with ward overview, patient search, patient detail drawer, observation entry modal, and alert centre.

## Quick Start

From the repository root:

```bash
npm install
npm install --prefix server
npm install --prefix client
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api`

If MongoDB is not running at `MONGODB_URI`, the server automatically starts in **mock-memory** mode with fictional demonstration records.

To seed a local MongoDB database (`mongodb://127.0.0.1:27017/surgiwatch`):

```bash
npm run seed
```

