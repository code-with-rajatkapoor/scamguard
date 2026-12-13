// Vercel routing: every /api/* path must reach the one server file.
//
// The old entry was a catch-all file (api/[...path].js). On Vercel that
// pattern matches only one path part, so /api/whatsapp/webhook and
// /api/whatsapp/status never reached the server. Vercel answered 404
// itself. One-part paths like /api/analyze worked, which hid the bug.
//
// This test proves three things:
// 1. vercel.json sends every /api/* request to /api/index, first.
// 2. api/ holds exactly that one entry file, and it hands the request
//    to the same Express app that server.js exports.
// 3. The app itself answers the two-part WhatsApp paths (never a plain
//    text 404 from the platform).

import { readFileSync, readdirSync } from 'node:fs';
import { setWhatsAppSender } from '../server.js';
import handler from '../api/index.js';
import app from '../server.js';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

// --- 1+2. The deploy files say and do the right thing -----------------------
const cfg = JSON.parse(readFileSync('vercel.json', 'utf8')) as {
  rewrites: Array<{ source: string; destination: string }>;
};
const first = cfg.rewrites[0];
check('first rewrite routes /api/* to /api/index', first?.source === '/api/:path*' && first?.destination === '/api/index', first);
const sources = cfg.rewrites.map((r) => r.source);
check(
  'known pages are rewritten to the app shell',
  ['/trust', '/poster', '/top-scams', '/guides/bank-kyc'].every((s) => sources.includes(s)),
  sources,
);
// A "?" in a rewrite source is not path-to-regexp syntax. Vercel rejects the
// whole file and the deploy fails with "invalid route source pattern". That is
// what stopped every deploy after b463aae from going live.
check(
  'no rewrite source uses a "?" (Vercel rejects it)',
  !sources.some((source) => source.includes('?')),
  sources,
);
check(
  'no catch-all rewrite is left',
  !sources.some((source) => source.includes('?!api/') || source.includes('(.*)')),
  sources,
);
check(
  'a missing file or unknown path is not rewritten',
  !sources.some((source) => source === '/:path*'),
  sources,
);

const apiFiles = readdirSync('api');
check('api/ holds only the one entry file', apiFiles.length === 1 && apiFiles[0] === 'index.js', apiFiles);
const entryText = readFileSync('api/index.js', 'utf8');
check('entry imports the shared app', entryText.includes("from '../server.js'") && entryText.includes('app(req, res)'));
check('no catch-all file remains', !apiFiles.some((f) => f.includes('...')));

// --- 3. The app answers two-part paths through the entry handler ------------
const sent: Array<{ to: string; text: string }> = [];
setWhatsAppSender(async (to: string, text: string) => {
  sent.push({ to, text });
  return true;
});

const server = app.listen(0);
const port = (server.address() as { port: number }).port;
delete process.env.WHATSAPP_APP_SECRET;

async function run() {
  // Through the real entry handler, the way Vercel calls it: a real HTTP
  // request served by the exported handler on a real socket. The fake
  // request objects we tried first lack what Express needs and give a
  // false 500, so this uses a real server instead.
  const handlerServer = (await import('node:http')).createServer(async (req, res) => {
    await handler(req, res);
  });
  await new Promise<void>((resolve) => handlerServer.listen(0, resolve));
  const handlerPort = (handlerServer.address() as { port: number }).port;
  const statusViaHandler = await fetch(`http://127.0.0.1:${handlerPort}/api/whatsapp/status`);
  const handlerBody = await statusViaHandler.json();
  check(
    'entry handler answers /api/whatsapp/status with JSON',
    statusViaHandler.status === 200 && 'ready' in handlerBody,
    statusViaHandler.status,
  );
  handlerServer.close();

  // The same paths over HTTP, the way Meta and a browser call them.
  const statusRes = await fetch(`http://127.0.0.1:${port}/api/whatsapp/status`);
  const statusBody = await statusRes.json();
  check('GET /api/whatsapp/status is 200 JSON, not a platform 404', statusRes.status === 200 && 'ready' in statusBody, statusRes.status);

  const webhookRes = await fetch(`http://127.0.0.1:${port}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=x&hub.challenge=42`);
  // Without a verify token the server honestly says 503. The point is it
  // answers at all, with JSON, instead of Vercel's plain text 404.
  const webhookBody = await webhookRes.text();
  check('GET /api/whatsapp/webhook reaches the server', webhookRes.status === 503 && webhookBody.includes('not set up'), webhookRes.status);

  const deepRes = await fetch(`http://127.0.0.1:${port}/api/whatsapp/anything/deeper`);
  check('deep unknown /api path gets the server JSON 404', deepRes.status === 404 && deepRes.headers.get('content-type')?.includes('json'), deepRes.status);
}

try {
  await run();
} catch (error) {
  check('routing test ran without error', false, String(error));
} finally {
  setWhatsAppSender(null);
  server.close();
}

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
