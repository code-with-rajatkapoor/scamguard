// Vercel serverless entry for every /api/* path.
//
// This file holds no logic. It imports the Express app from server.js and
// hands each request to it, so /api/analyze, /api/whatsapp/webhook and the
// other routes behave exactly as they do with `node server.js`.
//
// vercel.json rewrites every /api/* request to this file. The old catch-all
// file (api/[...path].js) matched only one path part, so a two-part path
// like /api/whatsapp/webhook never reached the server and Vercel answered
// 404 itself. A plain rewrite has no such limit.

import app from '../server.js';

export default function handler(req, res) {
  return app(req, res);
}
