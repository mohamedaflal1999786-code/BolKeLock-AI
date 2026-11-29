# BolKeLock AI

**Good deals. Clear words.**

BolKeLock AI is a universal voice-first service agreement platform that transforms everyday spoken commitments into structured, clarified, mutually confirmed and verifiable digital records across service industries.

Customers and service providers can capture the work, clarify relevant terms, review the same version, confirm independently and retain a Trust Receipt. A private QR invitation opens the service-provider portal without an account.

## Languages

- Tamil mode uses `ta-IN` browser speech recognition and displays Tamil script.
- Tanglish mode uses Tamil recognition and a local Tamil-to-Latin transliteration/normalization layer. English words, digits and punctuation are preserved. Transliteration is heuristic; regional pronunciation and code-switching can vary, so every transcript is editable.
- English mode uses `en-IN` browser speech recognition.
- Browser speech recognition support and accuracy vary by browser, device and network. Recognition commonly requires microphone permission and an online browser service. Text input is always available. Speech synthesis uses available `ta-IN` or `en-IN` voices and may not be installed on every device.

No paid speech or transliteration API is required.

## Service directory

The agreement screen shows eight primary categories and an Other Services entry. Other Services opens a searchable directory of 20 category groups, individual service types and a custom service option. Category selection is optional; customers can start with voice or text immediately. A lightweight keyword matcher suggests a category and can be corrected by the customer.

## Run locally

Requires Node.js 22 or later and Docker for container execution.

```sh
cp .env.example .env
# DATABASE_URL is optional. Leave it unset for persistent local JSON judging mode.
npm ci
npm test
npm run test:e2e
npm start
```

The server listens on port 3000. Open `http://localhost:3000`. Health endpoint: `/healthz`.

With PostgreSQL, set `DATABASE_URL` server-side and run `npm run migrate`. When PostgreSQL is configured but unavailable, startup/requests fail clearly; the app does not silently switch to local JSON. Local judging mode stores data in the mounted data directory.

```sh
docker compose up --build
```

## Security and receipt scope

Invitation secrets are high-entropy random tokens; only token hashes are stored. Provider links expire. Participant roles are checked server-side. Each edit increments the agreement version and resets approvals; both parties must approve the same version before it locks. Locked content cannot be edited through the application. PostgreSQL values use parameterized statements and updates use revision compare-and-swap.

The QR link is a bearer invitation and should only be shared with the intended provider. A Trust Receipt hash checks content integrity; it does not establish identity or legal status. Public verification reveals receipt reference, version, confirmation time and hash, not service content.

## Product workflow

1. Speak or type a service description; category selection is optional.
2. Review the editable transcript and structured details. Missing conditions remain unresolved until participants address them.
3. Share the expiring QR invitation with the service provider.
4. Review the provider response and proposed final condition.
5. Customer and service provider independently approve the same version.
6. Download the bilingual PDF Trust Receipt or verify its hash.

## Development

```sh
npm test
npm run test:e2e
npm run migrate
```

Automated tests cover local JSON behavior, PostgreSQL persistence when `DATABASE_URL` is present, QR issuance, role separation, stale versions, approval reset, locking, hash verification, PDF generation, directory search and category suggestion. Playwright uses two separate browser contexts for the customer/provider flow.
