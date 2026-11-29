# BolKeLock AI — Hackathon Submission Notes

## Project description

**BolKeLock AI is a universal voice-first service agreement platform that transforms everyday spoken commitments into structured, clarified, mutually confirmed and verifiable digital records across service industries.**

Customers can speak or type in Tamil, Tanglish or English, select a service category or leave it unset, review an editable transcript and structured terms, and invite a service provider through a private QR link. Both parties review the same version, independently confirm it, and receive a bilingual Trust Receipt with a SHA-256 content hash and privacy-preserving verification page.

The core innovation is the **Voice Agreement Mirror**: a shared agreement view that keeps the customer’s original request and the service provider’s clarification visible alongside the final condition. The **Agreement Difference Engine** is implemented as a versioned, structured comparison: edits create a new version and clear prior approvals, so both participants must approve identical terms before the record locks.

### What is implemented

- Tamil, Tanglish and English modes; local Tamil-script transliteration/normalization for Tanglish, editable transcripts, browser speech input and text fallback.
- Eight primary service categories, a searchable 20-group directory and custom services.
- Rule-based service suggestions and category-aware clarification prompts.
- Zero-login service-provider invitation, real QR generation and role-separated endpoints.
- Independent same-version approvals, approval reset on edits, locked receipts and content-hash verification.
- Bilingual PDF Trust Receipt, local JSON Docker judging mode and PostgreSQL storage when `DATABASE_URL` is configured.

### Technical boundaries

Browser speech recognition and synthesis depend on the browser, operating system, microphone permission, installed voices and network. Tanglish accuracy is not guaranteed; all transcripts can be corrected. The system does not verify participant identity or make a legal-enforceability claim. Public verification shows receipt metadata and content integrity without disclosing service terms.

## Three-minute demo recording script (2:50)

**0:00–0:15 — Set the context**  
On the landing page: “Everyday service work is often agreed in conversation. BolKeLock helps both sides make the work, costs and conditions clear in a language they use.”

**0:15–0:40 — Start without a forced category**  
Open a new agreement and show the eight primary categories plus Other Services. Leave the category unselected. Choose Tanglish mode, speak or enter the test narration: “Phone display replacement, 1500 rupees. Please don’t access my data without asking.” Show the editable Latin-script transcript and the suggested category. State that browser recognition accuracy varies and edits are supported.

**0:40–1:05 — Review and clarify**  
Show the extracted service, amount and optional completion date. Point out that missing warranty, data handling or replacement-part conditions remain unresolved rather than being invented. Continue to the relevant clarification question.

**1:05–1:30 — Invite the service provider**  
Create the private invitation. Show the generated QR and invitation URL. Open the invitation in a second independent browser profile to demonstrate the zero-login provider view.

**1:30–1:55 — Provider response and difference**  
Enter a provider clarification and a proposed final condition. Show the original customer request beside the provider’s response and proposed final condition. Explain that this is the shared agreement version both people will review.

**1:55–2:20 — Mutual confirmation**  
Confirm as the service provider in the second profile. Return to the customer profile and confirm the same version. Show the agreement locking only after both approvals. Note that a later edit would create a new version and reset approvals.

**2:20–2:45 — Trust Receipt**  
Show the actual receipt screen, reference, version, timestamps and SHA-256 hash. Download the bilingual PDF and open the privacy-preserving verification page. Explain: “Verification checks that the receipt content matches its hash; it does not prove identity or legal status.”

**2:45–2:50 — Close**  
“BolKeLock AI: Good deals. Clear words.”

### Recording checklist

- Record the current deployed prototype, not a mockup.
- Use separate customer and provider browser profiles.
- Do not show secret invitation tokens in a public recording; blur or crop the bearer URL after opening the second session.
- Use a fresh test agreement and label all spoken values as demo scenario data.
- Capture the public receipt verifier only after mutual confirmation.
- Do not publish a video link until a real recording has been uploaded.

## Pilot and measurement proposal

Initial audience estimate: recruit **20 Tamil Nadu service providers** for a voluntary pilot. Assuming each active provider records **5–10 agreements monthly**, the initial operating cohort would generate **100–200 agreements per month**. This is a planning assumption, not a measured market-size claim.

Proposed first-90-day targets (not achieved results):

- 100 completed agreements across at least four service categories.
- At least 70% of started agreements reach two-party confirmation.
- Median time from first capture to confirmation below five minutes.
- At least 90% of voice-created transcripts receive an explicit user review before invitation.

Measure through opt-in pilot logs and short participant surveys. Report both completed and abandoned flows; do not infer legal outcomes from receipt verification.

## Submission portal status

The official Scaler × Wispr Flow portal was checked during preparation. The visible portal entry point is [hackos.scaler.com/wispr](https://hackos.scaler.com/wispr/). The official public Round 2 timeline lists “29 Nov — Submit your build.” The public page does not specify a cutoff time for that build submission; its 11:59 pm IST statement applies to registration closing on 27 Nov. Round-specific upload fields and file limits are not visible on the public page and must be checked in the authenticated dashboard. No submission has been made.
