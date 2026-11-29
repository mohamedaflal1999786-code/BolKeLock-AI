# BolKeLock AI — Studio V4

**Good deals. Clear words.** Voice-first agreement clarification for everyday service transactions, starting with motorcycle repair.

## Run the no-secret judging mode

Requires Node.js 22+.

```sh
npm ci
npm start
```

Open <http://localhost:3000>. Without `DATABASE_URL`, the app persists agreements in local JSON under `./data` (configurable with `DATA_DIR`). This is single-process judging mode. `docker compose up --build` runs the same workflow and stores data in a named Docker volume.

## PostgreSQL mode

Set `DATABASE_URL` only in a private environment variable store. Do not place the value in the repository, browser code, screenshots, or chat. Run the idempotent schema migration with `npm run migrate`, then `npm start`. When a database URL is configured, startup and database errors fail closed; the app will not switch to local JSON. The existing Neon `agreements` table is used, with parameterized SQL and revision compare-and-swap for concurrent writes.

Vercel requires `DATABASE_URL`. Local JSON storage is not used there.

## Tests

```sh
npm test
npm run test:e2e
```

The API tests cover input validation, role separation, QR creation, stale revisions, approval reset, mutual locking, immutable receipts, hash verification, PDF output, and concurrent update conflicts. Playwright uses two isolated browser contexts for the customer and mechanic journey. CI runs these against PostgreSQL 17 and starts the Docker image to verify `/healthz`.

## Product behavior and limitations

- Browser speech recognition and speech synthesis are optional; availability and Tanglish accuracy depend on the browser. Text entry remains available.
- Invitation possession identifies a link role, not a verified person.
- The Trust Receipt records confirmed terms and provides a SHA-256 content-integrity check. It does not establish identity, legal enforceability, or dispute outcomes.
- Public verification reveals only the receipt reference, version, confirmation time, and matching hash; it does not disclose agreement text.
- The receipt PDF contains English and Tamil labels and terms. Tamil text uses the bundled Noto Sans Tamil font (SIL Open Font License).
