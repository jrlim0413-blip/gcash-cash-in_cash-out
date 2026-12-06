import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  createLedgerEntry,
  createUser,
  deleteLedgerEntry,
  findUserByUsername,
  getLedgerEntries,
  getSettings,
  getSummary,
  getUserCount,
  updateSettings
} from './db.js';
import { createToken, hashPassword, requireAuth, verifyPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', database: 'supabase', timestamp: new Date().toISOString() });
});

app.get('/api/auth/status', async (_req, res) => {
  try {
    const count = await getUserCount();
    res.json({ needsSetup: count === 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/setup', async (req, res) => {
  try {
    const count = await getUserCount();
    if (count > 0) {
      return res.status(403).json({ error: 'Admin account already exists. Please sign in.' });
    }
    const { username, full_name, password } = req.body || {};
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const password_hash = hashPassword(String(password));
    const user = await createUser({ username, full_name, password_hash, role: 'ADMIN' });
    const token = createToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    const user = await findUserByUsername(username);
    if (!user || !verifyPassword(String(password), user.password_hash)) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }
    const safeUser = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role
    };
    const token = createToken(safeUser);
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/summary', requireAuth, async (req, res) => {
  try {
    const period = req.query.period || 'today';
    const summary = await getSummary(period);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/entries', requireAuth, async (req, res) => {
  try {
    const { type, category, search, limit, offset } = req.query;
    const data = await getLedgerEntries({ type, category, search, limit, offset });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/entries', requireAuth, async (req, res) => {
  try {
    const entry = await createLedgerEntry(req.body);
    const summary = await getSummary(req.body.period || 'today');
    res.status(201).json({ entry, summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/entries/:id', requireAuth, async (req, res) => {
  try {
    const result = await deleteLedgerEntry(req.params.id);
    const summary = await getSummary(req.query.period || 'today');
    res.json({ ...result, summary });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/settings', requireAuth, async (_req, res) => {
  try {
    res.json(await getSettings());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/settings', requireAuth, async (req, res) => {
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
