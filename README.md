# BolKeLock AI — Studio V4 prototype

**Good deals. Clear words.** A voice-first mutual clarification prototype for everyday service agreements, starting with motorcycle repair.

## Run locally

Requires Node.js 22 or later. No API keys or database are required for this prototype.

```sh
node server.mjs
```

Open <http://localhost:3000>. Persistent local JSON data is written to `./data/agreements.json` (or `DATA_DIR`). The local store is single-process and is not suitable for a public multi-instance deployment.

Run the included API checks:

```sh
node test.mjs
```

## Docker

```sh
docker compose up --build
```

Open <http://localhost:3000>. The named `agreements` volume persists local data. Health endpoint: `/healthz`.

## Prototype limits — read before presenting

- This release uses a local JSON file, not Neon PostgreSQL. The Neon schema in `migrations/001.sql` is not wired to the app.
- The mechanics invitation and two-role workflow use private bearer links, but the included UI has local-preview paths and must not be represented as a verified identity system.
- It does not yet provide scannable QR images, a public receipt verifier, bilingual downloadable PDF generation, or a production history portal.
- Speech recognition and synthesis depend on browser support and may send audio to a browser vendor. Tanglish transcription is not guaranteed. Text entry is available.
- The sample agreement button is explicitly a sample; it is not stored as a real user agreement unless the user submits it.
- Trust Receipts are records of the displayed terms and link possession. They do not prove identity, legal enforceability, or dispute outcomes.

Do not deploy this prototype as a public production service until durable PostgreSQL storage, token protection, multi-session browser checks, and the listed missing flows are implemented and verified.
