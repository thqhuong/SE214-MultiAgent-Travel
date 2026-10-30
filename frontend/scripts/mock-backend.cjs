// Local-only API responder for manual frontend interaction checks.
// Start with: node scripts/mock-backend.cjs (from frontend/). It binds to loopback only.
const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = '127.0.0.1';
const PORT = Number(process.env.MOCK_BACKEND_PORT || 8001);
const EXAMPLES = path.resolve(__dirname, '../../backend/examples/v2');
const FIXTURES = path.resolve(__dirname, '../src/fixtures');
const responseFile = (file) => fs.readFileSync(path.join(EXAMPLES, file), 'utf8');
const fixtureFile = (file) => fs.readFileSync(path.join(FIXTURES, file), 'utf8');
const failOnceCounts = new Map();
let requestNumber = 0;

const sendJson = (res, status, body, headers = {}) => {
  if (res.destroyed || res.writableEnded) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(JSON.stringify(body));
};

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => { raw += chunk; });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); }
      catch (error) { reject(error); }
    });
    req.on('error', reject);
  });
}

function directiveFor(payload) {
  const destination = String(payload.destination?.query || '');
  const match = destination.match(/^\[(SLOW|FAST|FAIL-ONCE|FAIL-422|FAIL-503)\]\s*/i);
  return {
    destination,
    cleanDestination: match ? destination.slice(match[0].length) : destination,
    scenario: match?.[1]?.toUpperCase() || 'DEFAULT',
  };
}

function sendPlan(res, requestId, destinationName) {
  const plan = JSON.parse(responseFile('plan_response.json'));
  plan.request_id = requestId;
  plan.generated_at = new Date().toISOString();
  if (destinationName) {
    plan.resolved_locations.destination.name = destinationName;
  }
  sendJson(res, 200, plan);
}

const server = http.createServer(async (req, res) => {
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
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(responseFile('capabilities_response.json'));
    return;
  }

  if (req.method === 'GET' && url.startsWith('/api/v2/places/search')) {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(responseFile('search_response.json'));
    return;
  }

  if (req.method === 'POST' && url.startsWith('/api/v2/plans')) {
    const id = ++requestNumber;
    let directive;
    try {
      directive = directiveFor(await readJson(req));
    } catch {
      sendJson(res, 400, {
        request_id: `mock-${id}`,
        error: {
          code: 'INVALID_INPUT',
          message: 'Request body is not valid JSON.',
          retryable: false,
          details: {},
        },
      });
      return;
    }

    const { scenario, destination, cleanDestination } = directive;
    console.log(`[mock ${id}] POST /api/v2/plans scenario=${scenario} destination="${destination}"`);
    res.on('close', () => {
      if (!res.writableEnded) console.log(`[mock ${id}] client cancelled request`);
    });

    if (scenario === 'FAIL-422') {
      const error = JSON.parse(fixtureFile('error_422_invalid_input.json'));
      error.request_id = `mock-${id}`;
      sendJson(res, 422, error);
      return;
    }

    if (scenario === 'FAIL-503') {
      const error = JSON.parse(fixtureFile('error_503_provider_unavailable.json'));
      error.request_id = `mock-${id}`;
      sendJson(res, 503, error, { 'Retry-After': '1' });
      return;
    }

    if (scenario === 'FAIL-ONCE') {
      const attempt = (failOnceCounts.get(cleanDestination) || 0) + 1;
      failOnceCounts.set(cleanDestination, attempt);
      if (attempt === 1) {
        const error = JSON.parse(fixtureFile('error_503_provider_unavailable.json'));
        error.request_id = `mock-${id}`;
        sendJson(res, 503, error, { 'Retry-After': '1' });
        return;
      }
    }

    const delayMs = scenario === 'SLOW' ? 4000 : scenario === 'FAST' ? 100 : 0;
    const reply = () => sendPlan(res, `mock-${id}`, cleanDestination || undefined);
    if (delayMs) {
      setTimeout(reply, delayMs);
    } else {
      reply();
    }
    return;
  }

  sendJson(res, 404, {
    error: { code: 'NOT_FOUND', message: 'Endpoint not found.' },
  });
});

server.listen(PORT, HOST, () => {
  console.log(`[Interaction test backend] http://${HOST}:${PORT}`);
  console.log('Prefixes: [SLOW], [FAST], [FAIL-ONCE], [FAIL-422], [FAIL-503]');
});
