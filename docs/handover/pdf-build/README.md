# Building the handover PDFs

The PDFs in `docs/handover/pdf/` are generated from the Markdown volumes in `docs/handover/`.

```bash
# one-time: tools outside the repo (the repo itself needs no new dependency)
mkdir -p /tmp/pdf-tools && cd /tmp/pdf-tools && npm init -y && npm i marked puppeteer-core

# from the repo root
node docs/handover/pdf-build/gen-api-reference.mjs        # refreshes 05-api-reference.md from the route files
PDF_TOOLS=/tmp/pdf-tools node docs/handover/pdf-build/build-pdfs.mjs
```

Requires Google Chrome (set `CHROME=/path/to/chrome` if it is not in the macOS default location).

- `screenshots/` (one folder up) holds the User Manual images, taken from a local demo copy with fictional data.
- `diagrams/` holds the architecture and donation-flow SVGs used by Volume 1.
- To retake screenshots: run the API and web locally on a **throw-away database** (`pnpm db:migrate && pnpm db:seed`, `PAYMENTS_SIMULATOR=1`), add a few demo donations/children, then capture the pages with Chrome (the capture scripts are not kept in the repo; any headless-browser script works).
