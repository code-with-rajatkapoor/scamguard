// API validation test — runs with: npx tsx test/api.test.ts
//
// The Express app is started on a free port and asked the questions a broken
// client asks. The check that matters: a malformed JSON body is the client's
// fault, so it must answer 400, not 500.

import app from '../server.js';

interface ApiCase {
  name: string;
  path: string;
  body?: string;
  method?: string;
  expectedStatus: number;
  expectedText?: string;
}

const cases: ApiCase[] = [
  {
    name: 'malformed JSON body',
    path: '/api/analyze',
    body: '{bad',
    expectedStatus: 400,
    expectedText: 'not valid JSON',
  },
  {
    name: 'empty JSON object',
    path: '/api/analyze',
    body: '{}',
    expectedStatus: 400,
    expectedText: 'Please provide suspicious content',
  },
  {
    name: 'bulk list over the limit',
    path: '/api/analyze-bulk',
    body: JSON.stringify({ texts: Array.from({ length: 21 }, () => 'hello') }),
    expectedStatus: 400,
    expectedText: 'Maximum 20 texts',
  },
  {
    name: 'unknown API path',
    path: '/api/does-not-exist',
    method: 'GET',
    expectedStatus: 404,
    expectedText: 'Not found',
  },
  {
    name: 'known phishing domain lookup',
    path: '/api/phishing-domains?domain=paypa1.com',
    method: 'GET',
    expectedStatus: 200,
    expectedText: '"isKnownPhishing":true',
  },
];

const failures: string[] = [];
let passed = 0;

async function main() {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const c of cases) {
      const response = await fetch(base + c.path, {
        method: c.method ?? 'POST',
        headers: c.method === 'GET' ? undefined : { 'Content-Type': 'application/json' },
        body: c.method === 'GET' ? undefined : c.body,
      });
      const text = await response.text();
      const statusOk = response.status === c.expectedStatus;
      const textOk = c.expectedText ? text.includes(c.expectedText) : true;
      const ok = statusOk && textOk;

      console.log(
        `[${ok ? 'PASS' : 'FAIL'}] ${c.name.padEnd(28)} status=${response.status} body=${JSON.stringify(text.slice(0, 90))}`
      );

      if (ok) {
        passed++;
      } else {
        failures.push(
          `${c.name}: expected ${c.expectedStatus}${c.expectedText ? ` with ${JSON.stringify(c.expectedText)}` : ''}, got ${response.status} ${JSON.stringify(text.slice(0, 120))}`
        );
      }
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  console.log(`\n${passed}/${cases.length} API cases passed` + (failures.length ? `\n${failures.length} FAILURE(S)` : ''));
  if (failures.length) {
    for (const f of failures) console.error('  - ' + f);
    process.exitCode = 1;
  } else {
    console.log('All API tests passed.');
  }
}

void main();
