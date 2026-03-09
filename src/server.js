const path = require('path');
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = Number(process.env.PORT || 3000);
const ZOOMINFO_BASE_URL = process.env.ZOOMINFO_BASE_URL || 'https://api.zoominfo.com';
const ZOOMINFO_API_KEY = process.env.ZOOMINFO_API_KEY || '';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

const db = {
  contacts: [],
  companies: []
};

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
}

function validatePayload(type, payload) {
  if (type === 'contacts') {
    if (!payload.name || !payload.email) {
      return 'Contact requires name and email';
    }
  }

  if (type === 'companies') {
    if (!payload.name || !payload.domain) {
      return 'Company requires name and domain';
    }
  }

  return null;
}

async function enrichFromZoomInfo(recordType, record) {
  if (!ZOOMINFO_API_KEY) {
    return {
      source: 'mock',
      message: 'Set ZOOMINFO_API_KEY to call ZoomInfo in production.',
      confidence: 0.35,
      enrichedAt: new Date().toISOString(),
      suggestedIndustry: recordType === 'companies' ? 'Technology' : undefined,
      suggestedTitle: recordType === 'contacts' ? 'Director' : undefined
    };
  }

  // Placeholder request contract for ZoomInfo endpoints.
  // Replace endpoint and payload shape based on your ZoomInfo product plan.
  const endpoint = `${ZOOMINFO_BASE_URL}/lookup/${recordType.slice(0, -1)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ZOOMINFO_API_KEY}`
    },
    body: JSON.stringify(record)
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ZoomInfo request failed (${response.status}): ${body}`);
  }

  return response.json();
}

function addRecord(type, payload) {
  const id = createId(type === 'contacts' ? 'ct' : 'co');
  const record = {
    id,
    ...payload,
    createdAt: new Date().toISOString(),
    enrichment: null
  };

  db[type].push(record);
  io.emit(`${type}:created`, record);
  return record;
}

app.get('/api/contacts', (_, res) => {
  res.json(db.contacts);
});

app.get('/api/companies', (_, res) => {
  res.json(db.companies);
});

app.post('/api/:type(contacts|companies)', (req, res) => {
  const { type } = req.params;
  const error = validatePayload(type, req.body);

  if (error) {
    res.status(400).json({ error });
    return;
  }

  const created = addRecord(type, req.body);
  res.status(201).json(created);
});

app.post('/api/enrich/:type(contacts|companies)/:id', async (req, res) => {
  const { type, id } = req.params;
  const record = db[type].find((item) => item.id === id);

  if (!record) {
    res.status(404).json({ error: `${type.slice(0, -1)} not found` });
    return;
  }

  try {
    const enrichment = await enrichFromZoomInfo(type, record);
    record.enrichment = enrichment;
    io.emit(`${type}:enriched`, record);
    res.json(record);
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
});

io.on('connection', (socket) => {
  socket.emit('bootstrap', db);
});

server.listen(PORT, () => {
  console.log(`CRM server running at http://localhost:${PORT}`);
});
