// Lightweight zero-dependency HTTP server simulating FastAPI Backend on port 8000
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8000;

const server = http.createServer((req, res) => {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = req.url || '';

  if (req.method === 'GET' && url.startsWith('/api/v2/capabilities')) {
    const capPath = path.resolve(__dirname, '../../backend/examples/v2/capabilities_response.json');
    if (fs.existsSync(capPath)) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(fs.readFileSync(capPath, 'utf8'));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', data_mode: 'fixture' }));
    return;
  }

  if (req.method === 'POST' && url.startsWith('/api/v2/plans')) {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        // If destination contains 'Tân Phú' or special flag, simulate 422 ambiguous
        if (payload.destination && payload.destination.query && payload.destination.query.toLowerCase().includes('tân phú')) {
          const ambigPath = path.resolve(__dirname, '../../backend/examples/v2/error_422_location_ambiguous.json');
          if (fs.existsSync(ambigPath)) {
            res.writeHead(422, { 'Content-Type': 'application/json' });
            res.end(fs.readFileSync(ambigPath, 'utf8'));
            return;
          }
        }

        // Default response: complete feasible plan
        const planPath = path.resolve(__dirname, '../../backend/examples/v2/plan_response.json');
        if (fs.existsSync(planPath)) {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(fs.readFileSync(planPath, 'utf8'));
          return;
        }

        const fallbackPath = path.resolve(__dirname, '../src/fixtures/response_complete_feasible.json');
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(fs.readFileSync(fallbackPath, 'utf8'));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { code: 'INVALID_INPUT', message: 'Malformed JSON payload' } }));
      }
    });
    return;
  }

  // Not found
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Endpoint not found' } }));
});

server.listen(PORT, () => {
  console.log(`[Backend API v2 Mock] Server running on http://localhost:${PORT}`);
  console.log(`[Backend API v2 Mock] Endpoints: GET /api/v2/capabilities, POST /api/v2/plans`);
});
