import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import routes from './routes.js';
import { connectStore, getDataMode } from './store.js';

const PORT = Number(process.env.PORT) || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || '';

const app = express();

app.use(
  cors({
    origin: CLIENT_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS']
  })
);
app.use(express.json({ limit: '100kb' }));

app.use('/api', routes);

app.use((_req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON request body.' });
  }
  console.error('[SurgiWatch] Unexpected error:', err.message);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
});

async function start() {
  await connectStore(MONGODB_URI);
  app.listen(PORT, () => {
    console.log(
      `[SurgiWatch] Server listening on http://localhost:${PORT} (mode: ${getDataMode()}, simulation-only)`
    );
  });
}

start();

