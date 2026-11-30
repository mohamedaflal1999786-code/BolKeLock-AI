<div align="center">

# BolKeLock AI

### Good deals. Clear words.

**A universal voice-first service agreement platform**

[Open the live application](https://bolkelock-ai.vercel.app) · [Source code](https://github.com/mohamedaflal1999786-code/BolKeLock-AI) · [Hackathon portal](https://hackos.scaler.com/wispr/)

Built by **Unknown GenZ** for **Scaler × Wispr Flow — India Runs on Voice**, Everyday Access track.

</div>

BolKeLock AI turns everyday spoken service commitments into structured, clarified, mutually confirmed and verifiable digital records. Customers can speak or type a request in Tamil, Tanglish or English. A service provider can open a private QR invitation without installing an app or creating an account, respond, review the proposed terms and independently confirm the same agreement version.

> The Trust Receipt records confirmed content and checks its integrity. It does not independently verify identity, guarantee legal enforceability or determine disputes.

## The problem

People often agree on repairs, home services, tailoring, freelance work and other everyday jobs through short spoken conversations. Price, completion timing, materials, extra charges and warranty conditions may remain unclear or be remembered differently. Long forms, English-only interfaces and account requirements can also block access.

## The solution

BolKeLock AI provides a voice-led path to capture a request, extract useful terms, surface relevant unknowns, ask for clarification and put one version in front of both participants. Each person confirms independently. Edits advance the version and clear previous approvals; a locked agreement produces a language-adaptive Trust Receipt with a read-only QR integrity check.

## What is different

The core interaction is a **Voice Agreement Mirror**: both people can review the same structured terms while preserving the original request and actual provider response. A deterministic **Agreement Difference Engine** presents provider-proposed changes for review. Suggested or extracted details remain editable and do not become agreed terms until both participants confirm the same version.

## Voice-first journey

1. The customer speaks or types a service request; category selection is optional.
2. Browser speech recognition supplies a draft. Tamil can be transliterated into Latin-script Tanglish, and context-aware vocabulary normalization can correct supported service terms. The user can edit the transcript.
3. Local extraction suggests a concise service title, category, price and completion information where present. Missing or conflicting values remain unresolved for review.
4. The customer reviews the terms and creates an expiring, private provider invitation with a scannable QR code.
5. The provider opens the invitation without an account, reviews the request and can dictate a clarification using the same voice controls.
6. The provider proposes a revised condition. Both people review and confirm the same version independently.
7. The locked agreement can generate a PDF Trust Receipt and read-only QR verification page.

```mermaid
sequenceDiagram
    actor Customer
    participant Browser as Voice and agreement UI
    participant Server as BolKeLock server
    actor Provider
    Customer->>Browser: Speak or edit request
    Browser->>Browser: Recognize, normalize, extract, ask clarification
    Browser->>Server: Create versioned agreement
    Server-->>Browser: Private expiring invitation and QR
    Provider->>Server: Open invitation with bearer token
    Provider->>Browser: Review and dictate clarification
    Browser->>Server: Submit provider proposal
    Customer->>Server: Confirm displayed version
    Provider->>Server: Confirm same displayed version
    Server-->>Browser: Locked record and Trust Receipt
    Browser-->>Customer: PDF and read-only verification QR
```

## Tamil, Tanglish and English

- **Tamil:** requests Tamil (`ta-IN`) speech recognition when the browser offers it and displays Tamil-script text.
- **Tanglish:** uses Tamil recognition as its locale where available, then applies local Tamil-to-Latin transliteration and a limited service-vocabulary correction layer. It does not translate a Tamil sentence into English.
- **English:** requests Indian English (`en-IN`) recognition.

Speech recognition is browser and device dependent, may require a network connection, and can make mistakes in code-switched speech. The application keeps text editable and does not claim Wispr Flow-level accuracy or an accuracy percentage. Browser speech synthesis uses installed voices when available. Text input is the compatibility fallback. No paid speech or translation API is required.

The shared microphone controller keeps finalized transcript content in the editable field across ordinary pause/resume and bounded recognition restarts. It shows listening, processing, reconnecting, paused, unavailable and done states. Draft text is kept in session storage scoped to agreement and participant role; microphone audio is not stored by the application. Browser-native speech services may process audio under the browser vendor’s own policies.

## Universal service coverage

The creation screen offers eight common categories plus **Other Services**. The searchable directory contains 20 groups, individual service types and a custom service option. The list is centralized in `public/services.js`; category detection is a suggestion and does not block voice-first agreement creation.

## Screenshots

Screenshots below are generated by the Playwright workflow from the running application. The repository includes real desktop and mobile captures. CI also uploads a provider voice reply screenshot after the two-session workflow runs.

| Customer capture | Structured agreement review |
|---|---|
| ![Mobile voice capture screen with editable transcript and recording controls](./docs/screenshots/universal-mobile-capture.png) | ![Mobile structured agreement preview with extracted service and key terms](./docs/screenshots/universal-mobile-extracted-agreement.png) |

| Trust Receipt |
|---|
| ![Mobile Trust Receipt screen with verification action](./docs/screenshots/universal-mobile-receipt.png) |

## Architecture

```mermaid
flowchart LR
    UI[Browser UI] --> Voice[Browser speech recognition and synthesis]
    Voice --> Language[Tamil, Tanglish and English normalization]
    Language --> Extract[Local category and agreement extraction]
    UI --> API[Node.js HTTP API]
    Extract --> API
    API --> Auth[Invitation and participant role checks]
    Auth --> Store[Persistence adapter]
    Store --> PG[Neon PostgreSQL in production]
    Store --> JSON[Mounted JSON storage in judging mode]
    API --> Receipt[PDFKit receipt and local QR generation]
    Receipt --> Verify[Read-only SHA-256 verification route]
```

**Speech processing:** Web Speech API recognition → language-mode normalization → Tanglish transliteration and context-aware exact-token service vocabulary correction → editable transcript → deterministic agreement extraction. Recognition alternatives are browser-dependent; no experimental phrase-biasing API is assumed.

**Persistence:** `DATABASE_URL` enables PostgreSQL storage and migrations. If it is absent, the application uses the persistent local JSON directory. A configured PostgreSQL failure is surfaced; the application does not silently switch stores.

## Technology

- Node.js 22+ server using the built-in HTTP stack and ES modules.
- PostgreSQL using `pg`; Neon is the production database.
- PDFKit with embedded Noto Sans and Noto Sans Tamil fonts.
- Local QR generation with `qrcode`.
- Browser-native Web Speech API when supported.
- Playwright for two-context browser workflow tests; Node’s test runner for unit and API tests.
- Docker and Docker Compose for keyless local judging mode.

## Security and privacy

- Provider invitation tokens are high-entropy bearer secrets; only token hashes are persisted. Invitations expire.
- Customer and provider roles are validated server-side. The QR invitation grants provider access only; it does not prove identity.
- Agreement updates are version checked. Changes reset approvals; locked agreements reject modifications through the application.
- SQL values are parameterized. Receipt verification is read-only and public by default without exposing the full service transcript or contact details.
- Agreement hashes verify content integrity, not the identity of a participant or the truth of the underlying statements.
- Do not share private invitation links publicly. Keep `DATABASE_URL` in a server-side environment store and never commit real `.env` files.

## Run locally

Requirements: Node.js 22 or later. Docker is needed only for the container path.

```sh
git clone https://github.com/mohamedaflal1999786-code/BolKeLock-AI.git
cd BolKeLock-AI
# No .env file or API key is required for local judging mode.
docker compose up --build
```

Open **http://localhost:3000**. Health endpoint: **http://localhost:3000/healthz**. Docker Compose mounts a named volume for local agreement persistence. To stop the container, press `Ctrl+C`; to remove the container while retaining the named data volume, use `docker compose down`.

For a source checkout without Docker:

```sh
npm ci
npm test
npm run test:e2e
npm start
```

The server listens on port `3000` by default (`PORT` can override it). To test the two-person flow, use one browser session to create an agreement and a separate private/incognito session to open the provider invitation QR or link. The provider session needs no account. Keep the invitation private.

## Optional PostgreSQL configuration

For a private PostgreSQL instance, copy `.env.example` to a local, untracked `.env`, set `DATABASE_URL` to a server-side connection string and run migrations before starting the app:

```sh
npm run migrate
npm start
```

`DATABASE_URL` is optional only for local JSON judging mode. Do not put it in frontend variables or publish it in logs. Production on Vercel requires the server-side value to be configured in the project environment. Do not configure the production database in a public source file.

## Tests and continuous integration

`npm test` runs local JSON/API behavior, universal service and extraction tests, language normalization tests and mocked microphone-session tests. The speech controller tests simulate recognition events; they are **not** physical microphone accuracy measurements. `npm run test:e2e` exercises two independent Playwright browser contexts and the mutual-confirmation workflow. GitHub Actions additionally uses PostgreSQL 17, checks migrations and persistence, builds Docker and starts a keyless container to check health.

[![BolKeLock CI](https://github.com/mohamedaflal1999786-code/BolKeLock-AI/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mohamedaflal1999786-code/BolKeLock-AI/actions/workflows/ci.yml)

## Dependencies and availability

Core local judging and service-agreement behavior do not require a paid AI key. PostgreSQL is required for production persistence and optional in local runs. Browser speech recognition requires a supported browser, microphone permission and often connectivity to the browser’s recognition service. Tamil and Tanglish recognition quality varies by device, environment, accent and code-switching. When speech recognition is missing or permission is denied, users can still edit or enter text.

## Known limitations

- Tanglish transliteration and service-word correction are deterministic heuristics, not a general-purpose speech language model. Review names, amounts, dates, negations and other critical terms before sharing.
- The browser may stop recognition after silence; the controller performs a bounded restart and preserves text, but continuous listening is subject to browser behavior and user permission.
- Speech synthesis quality and available Tamil voices vary by device.
- Physical microphone behavior must be checked on the target Android Chrome and other devices; CI uses mocked recognition events.
- QR invitations are bearer links and can be used by anyone who receives them until expiry. They do not authenticate a real-world person.
- No usage, accuracy, impact or benchmark statistics are claimed here.

## Launch and impact plan

The initial product is designed for everyday service exchanges where spoken scope, cost and timing need clarification. A small user pilot should measure transcript preservation, correction rate for critical terms, completion rate, clarification usefulness and time to mutual confirmation before any impact or recognition-quality claims are made. These are proposed measures, not achieved results.

## Hackathon context

The official portal describes **India Runs on Voice** as a three-round Scaler × Wispr Flow hackathon and lists Round 2 submissions for **29 November 2026**. Check the [official portal](https://hackos.scaler.com/wispr/) and the signed-in submission page for current instructions and submission status; round-specific requirements can change. BolKeLock AI is an independent team project and does not imply endorsement, partnership certification or sponsorship by Scaler or Wispr Flow.

## Team

**Team Name:** Unknown GenZ  
**Institution:** KIT — Kalaignarkarunanidhi Institute of Technology, Coimbatore, Tamil Nadu, India.

| Name | Role | Department |
|---|---|---|
| Mohamed Aflal | Team Leader | Artificial Intelligence & Data Science (AI & DS) |
| Harish Guhan | Team Member | Computer Science & Engineering (CSE) |
| Deepak | Team Member | Computer Science & Engineering (CSE) |

## Demo

No public demo-video URL is included because none has been verified. For a live walkthrough, use the website above and demonstrate customer voice capture, the reviewed extraction, the private invitation, provider voice reply, independent confirmation and receipt verification.

## License

No `LICENSE` file is present in the repository. Until the project owners add a license, the source should not be treated as open-source licensed for reuse. This README does not change the repository’s license status.
