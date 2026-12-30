# ScamGuard

[![CI](https://github.com/code-with-rajatkapoor/scamguard/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/code-with-rajatkapoor/scamguard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

ScamGuard analyzes suspicious messages and links with a rule-based threat engine. Optional Gemini verdicts complement the rules; the app also supports screenshot OCR, QR scanning, local scan history, and report export.

**Live app:** <https://scamguard-omega.vercel.app>

## Highlights

- Rule-based phishing and scam indicators with risk levels and explanations
- Optional Gemini analysis; detection works without an API key
- Screenshot OCR and QR code scanning
- Six interface languages and scam phrase matching across multiple Indian languages
- Scan history stored on the device, plus PDF and CSV report export

## Run locally

Requirements: Node.js 20 or newer.

```bash
git clone https://github.com/code-with-rajatkapoor/scamguard.git
cd scamguard
npm ci
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. Set `GEMINI_API_KEY` in `.env` only if you want optional AI verdicts. See `.env.example` for available configuration.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

GitHub Actions runs these checks on pushes and pull requests to `main`.

## API

The Express service exposes `POST /api/analyze` for threat analysis and `GET /health` for service status. The Vite development server proxies API requests to the local backend.

## Privacy and safety

Scan history stays on the device. Avoid entering passwords, PINs, or sensitive financial information. Automated results can be wrong and should not replace careful review or professional security advice.

## License

MIT. See [LICENSE](LICENSE).
