const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'biz_data.json');
const LOG_FILE = path.join(DATA_DIR, 'change_log.json');

// Ensure data dir and files exist
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DEFAULT_DATA = {
  'domestic-hotel': { 'l页': [], 'd页': [], 'b页': [], 'o页': [] },
  'intl-hotel':      { 'l页': [], 'd页': [], 'b页': [], 'o页': [] },
  'domestic-flight': { 'l页': [], 'd页': [], 'b页': [], 'o页': [] },
  'intl-flight':     { 'l页': [], 'd页': [], 'b页': [], 'o页': [] },
};

function readJSON(file, fallback) {
  try {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) { /* corrupt file, use fallback */ }
  return fallback;
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

// Ensure data files exist
if (!fs.existsSync(DATA_FILE)) writeJSON(DATA_FILE, DEFAULT_DATA);
if (!fs.existsSync(LOG_FILE)) writeJSON(LOG_FILE, []);

// ====== Data API ======

// Get all biz data
app.get('/api/data', (_req, res) => {
  res.json(readJSON(DATA_FILE, DEFAULT_DATA));
});

// Add a record to bizKey/subTab
app.post('/api/data/:bizKey/:subTab', (req, res) => {
  const { bizKey, subTab } = req.params;
  const data = readJSON(DATA_FILE, DEFAULT_DATA);
  if (!data[bizKey] || !data[bizKey][subTab]) {
    return res.status(400).json({ error: 'Invalid bizKey or subTab' });
  }
  const record = req.body;
  if (!record.id) record.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  data[bizKey][subTab].push(record);
  writeJSON(DATA_FILE, data);
  res.json({ success: true, record });
});

// Update a record
app.put('/api/data/:bizKey/:subTab/:id', (req, res) => {
  const { bizKey, subTab, id } = req.params;
  const data = readJSON(DATA_FILE, DEFAULT_DATA);
  if (!data[bizKey] || !data[bizKey][subTab]) {
    return res.status(400).json({ error: 'Invalid bizKey or subTab' });
  }
  const list = data[bizKey][subTab];
  const idx = list.findIndex(r => r.id === id);
  if (idx < 0) return res.status(404).json({ error: 'Record not found' });
  list[idx] = req.body;
  writeJSON(DATA_FILE, data);
  res.json({ success: true, record: list[idx] });
});

// Delete a record
app.delete('/api/data/:bizKey/:subTab/:id', (req, res) => {
  const { bizKey, subTab, id } = req.params;
  const data = readJSON(DATA_FILE, DEFAULT_DATA);
  if (!data[bizKey] || !data[bizKey][subTab]) {
    return res.status(400).json({ error: 'Invalid bizKey or subTab' });
  }
  data[bizKey][subTab] = data[bizKey][subTab].filter(r => r.id !== id);
  writeJSON(DATA_FILE, data);
  res.json({ success: true });
});

// ====== Log API ======

app.get('/api/log', (_req, res) => {
  res.json(readJSON(LOG_FILE, []));
});

app.post('/api/log', (req, res) => {
  const logs = readJSON(LOG_FILE, []);
  const entry = req.body;
  if (!entry.id) entry.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  logs.unshift(entry);
  writeJSON(LOG_FILE, logs);
  res.json({ success: true, entry });
});

app.delete('/api/log', (_req, res) => {
  writeJSON(LOG_FILE, []);
  res.json({ success: true });
});

// ====== Serve HTML ======
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
