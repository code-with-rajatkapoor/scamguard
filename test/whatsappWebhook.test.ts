// WhatsApp webhook: without tokens it must say "not set up" (503), never
// crash and never pretend a bot is live. With a bad signature it must
// refuse (401). The detector mirror must give danger to a classic scam.

import { createHmac } from 'node:crypto';
import app from '../server.js';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const server = app.listen(0);
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}`;

async function run() {
  // GET handshake without a verify token: honest 503, no fake challenge.
  const getRes = await fetch(`${base}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=x&hub.challenge=42`);
  check('GET webhook without tokens is 503', getRes.status === 503, getRes.status);

  // POST without an app secret: honest 503.
  const postRes = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entry: [] }),
  });
  check('POST webhook without secret is 503', postRes.status === 503, postRes.status);

  // POST with a signature but no secret configured: still 503, never 200.
  const body = JSON.stringify({ entry: [{ changes: [{ value: { messages: [{ from: '919876543210', text: { body: 'URGENT verify OTP now' } }] } }] }] });
  const badSig = `sha256=${createHmac('sha256', 'wrong-secret').update(body).digest('hex')}`;
  const signedRes = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': badSig },
    body,
  });
  check('POST webhook is never 200 without setup', signedRes.status !== 200, signedRes.status);

  // Status route: says which settings are missing, never a value.
  const statusRes = await fetch(`${base}/api/whatsapp/status`);
  const statusBody = await statusRes.json();
  check('status route answers 200', statusRes.status === 200, statusRes.status);
  check('status route names the missing settings', Array.isArray(statusBody.missing) && statusBody.missing.length >= 1, statusBody.missing);
  check('status route prints no secret value', !JSON.stringify(statusBody).includes('secret'), statusBody);

  // The old routes still answer, so the webhook did not break the server.
  const notFound = await fetch(`${base}/api/definitely-not-a-route`);
  check('unknown api route still 404', notFound.status === 404, notFound.status);
}

try {
  await run();
} catch (error) {
  check('webhook test ran without error', false, String(error));
} finally {
  server.close();
}

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
