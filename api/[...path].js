// Vercel serverless entry for every /api/* path.
//
// This file holds no logic. It imports the Express app from server.js and hands
// each request to it, so /api/analyze, /api/analyze-bulk, /api/expand and
// /api/phishing-domains behave exactly as they do with `node server.js`.
//
// The catch-all file name ([...path]) makes one function answer /api and every
// path below it.

import app from '../server.js';

export default function handler(req, res) {
  return app(req, res);
}
