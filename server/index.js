import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  createLedgerEntry,
  deleteLedgerEntry,
  getLedgerEntries,
  getSettings,
  getSummary,
  updateSettings
} from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'supabase', timestamp: new Date().toISOString() });
});

app.get('/api/summary', async (req, res) => {
  try {
    const period = req.query.period || 'today';
    const summary = await getSummary(period);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/entries', async (req, res) => {
  try {
    const { type, category, search, limit, offset } = req.query;
    const data = await getLedgerEntries({ type, category, search, limit, offset });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/entries', async (req, res) => {
  try {
    const entry = await createLedgerEntry(req.body);
    const summary = await getSummary(req.body.period || 'today');
    res.status(201).json({ entry, summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/entries/:id', async (req, res) => {
  try {
    const result = await deleteLedgerEntry(req.params.id);
    const summary = await getSummary(req.query.period || 'today');
    res.json({ ...result, summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/settings', async (_req, res) => {
  try {
    res.json(await getSettings());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', async (req, res) => {
  try {
    const updated = await updateSettings(req.body);
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Treasury API server (Supabase) running on http://localhost:${PORT}`);
  });
}

export default app;
