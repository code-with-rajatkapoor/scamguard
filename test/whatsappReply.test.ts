// WhatsApp reply order: the reply to the user must go OUT before the 200
// to Meta. On Vercel the function can stop as soon as the response is
// sent. Work after a sent response is cut off and never lands.
// So this test proves the order: it sends a slow fake Meta reply and
// checks that the 200 arrives only after the reply is done.
//
// Run with test settings set (see the test:whatsapp-reply script):
// WHATSAPP_APP_SECRET, WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_VERIFY_TOKEN.

import { createHmac } from 'node:crypto';
import app, { setWhatsAppSender } from '../server.js';

let failures = 0;
function check(name: string, ok: boolean, out?: unknown) {
  console.log(`[${ok ? 'PASS' : 'FAIL'}] ${name}${out === undefined ? '' : ` out=${JSON.stringify(out)}`}`);
  if (!ok) failures++;
}

const order: string[] = [];
const sent: Array<{ to: string; text: string }> = [];

// A slow fake Meta: it waits, then records the reply, then returns ok.
// If the handler answered Meta first, the 200 would arrive before this.
setWhatsAppSender(async (to: string, text: string) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  sent.push({ to, text });
  order.push('reply-sent');
  return true;
});

const server = app.listen(0);
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}`;
const secret = process.env.WHATSAPP_APP_SECRET || '';

function sign(body: string): string {
  return `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;
}

async function run() {
  check('test settings are set', secret.length > 0 && (process.env.WHATSAPP_TOKEN || '').length > 0);

  // 1) A danger message: reply must be sent before the 200 comes back.
  const dangerBody = JSON.stringify({
    entry: [{ changes: [{ value: { messages: [{ from: '919876543210', text: { body: 'URGENT: Your bank account will be blocked. Send OTP now and pay Rs 500 at https://fake-bank.example.com or police will arrest you' } }] } }] }],
  });
  const dangerRes = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sign(dangerBody) },
    body: dangerBody,
  });
  order.push('meta-answered');
  check('danger POST answers 200 EVENT_RECEIVED', dangerRes.status === 200 && (await dangerRes.text()) === 'EVENT_RECEIVED');
  check('reply was sent before the 200 to Meta', order.join(',') === 'reply-sent,meta-answered', order);
  check('danger reply goes to the sender', sent.length === 1 && sent[0].to === '919876543210', sent);
  check('danger reply says DANGER', sent.length === 1 && sent[0].text.includes('DANGER'), sent[0]?.text);
  check('danger reply gives the next steps', sent.length === 1 && sent[0].text.includes('1930'), sent[0]?.text);

  // 2) A safe message: still a reply, sent before the 200.
  order.length = 0;
  const safeBody = JSON.stringify({
    entry: [{ changes: [{ value: { messages: [{ from: '919876543210', text: { body: 'Meeting is at 4 pm tomorrow. Please bring the report.' } }] } }] }],
  });
  const safeRes = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sign(safeBody) },
    body: safeBody,
  });
  order.push('meta-answered');
  check('safe POST answers 200', safeRes.status === 200, safeRes.status);
  check('safe reply was sent before the 200', order.join(',') === 'reply-sent,meta-answered', order);
  check('safe reply says SAFE', sent.length === 2 && sent[1].text.includes('SAFE'), sent[1]?.text);

  // 3) A bad signature: no reply is sent at all, and no 200.
  order.length = 0;
  const before = sent.length;
  const badRes = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': 'sha256=deadbeef' },
    body: dangerBody,
  });
  check('bad signature is refused with 401', badRes.status === 401, badRes.status);
  check('bad signature sends no reply', sent.length === before, sent.length);

  // 4) A Meta event with no message text: 200, and no reply.
  const emptyBody = JSON.stringify({
    entry: [{ changes: [{ value: { statuses: [{ id: 'wamid.1', status: 'delivered' }] } }] }],
  });
  const emptyRes = await fetch(`${base}/api/whatsapp/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-hub-signature-256': sign(emptyBody) },
    body: emptyBody,
  });
  check('status-only event still answers 200', emptyRes.status === 200, emptyRes.status);
  check('status-only event sends no reply', sent.length === before, sent.length);

  // 5) The GET handshake still works with the verify token.
  const getRes = await fetch(`${base}/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=test-verify&hub.challenge=42`);
  check('GET handshake answers the challenge', getRes.status === 200 && (await getRes.text()) === '42', getRes.status);
}

try {
  await run();
} catch (error) {
  check('reply test ran without error', false, String(error));
} finally {
  setWhatsAppSender(null);
  server.close();
}

console.log(failures === 0 ? 'ALL OK' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
