# BriefReady

**Live URL:** https://briefready-rosy.vercel.app

> **Built by Team CodeVortex** for the *BriefReady Project Brief Review* hackathon (Round 2).

Paste **one** client project request from chat or email. BriefReady turns it into an editable, quote-verified project brief that separates what is **Confirmed**, **Unclear**, and **Missing**, quotes the client's exact words, produces a deliverables checklist and prioritized client questions, and **never presents an assumption as a fact**. Anything unsettled reads `"To be confirmed"`.

Works fully **with or without an API key** (no sign-up, no database, zero content stored on our server).

---

## Screenshots

### Landing Page (Dark SaaS)
![BriefReady landing page in dark mode](public/screenshots/landing-dark.png)

### Split Workspace — Manuscript & Review (Dark Mode)
![BriefReady workspace dark mode with numbered highlight markers, Proof Lock badge, and readiness ring](public/screenshots/workspace-dark.png)

### Split Workspace — Paper Mode (Editorial Cream Theme)
![BriefReady workspace in Paper mode with cream background, red margin line, and yellow marker highlights](public/screenshots/workspace-paper.png)

### Mobile Workspace (390px)
![BriefReady mobile workspace with pill tabs and fixed safe-area action bar](public/screenshots/workspace-mobile.png)

### How It Works / Judge Page
![BriefReady How It Works page showing the inline SVG verification pipeline diagram](public/screenshots/how-it-works.png)

---

## Core Features

### Basic Workflow
- **Paste box & live counter** (max `6,000` characters), **Analyse** action, and **six sample chips** (`Vague website`, `App MVP`, `Logo request`, `Contradictory request`, `Prompt-injection attempt`, `Well-specified request`). **Load sample** is available on every screen.
- **Bidirectional split view**: Read-only manuscript sheet beside the structured review. Numbered markers jump to and pulse the matching review card, and clicking `Marker #N` jumps back to the highlighted phrase. Includes **Copy original**.
- **Nine mandatory brief fields**: Goal, Pages/scope, Features, Content owner, Deadline, Budget, Platform/tech, Approval process, and Definition of done. Every point is stamped **✓ Confirmed**, **? Unclear**, or **! Missing** (never color alone).
- **Editable brief & deliverables checklist** built **only** from confirmed details; everything else stays `"To be confirmed"`. Inline editing labels fields `Edited by you`; every field displays its source (`From quote`, `Client choice`, `Client reply`, `Edited by you`, or `Not stated`).
- **Prioritized client questions**: `P1` blocks starting, `P2` affects scope, `P3` nice to know. Copy one, copy all, or copy in **email format**.
- **Export & persistence**: Copy Markdown, download `.md`, print stylesheet (browser *Save as PDF*), `localStorage` autosave, undo/redo, and Clear all.
- **Brief readiness ring**: 9-segment progress bar + ring reporting `"Not ready to quote"`, `"Almost ready"`, or `"Ready to start"`.
- **Judge walkthrough**: Focus-trapped, `Esc`-closable tour that loads a sample and steps through all three differentiators.
- **Dark SaaS + Paper mode toggle**: Respects `prefers-color-scheme` on first load, remembers your choice, and supports direct links via `?theme=paper` or `?theme=dark`.

### Three Signature Differentiators
1. **Interpretation Forks** — For each vague term (`modern`, `simple`, `ASAP`, `quickly`, `user-friendly`, `etc.`, etc.), renders 2–3 side-by-side cards labelled `POSSIBLE READING, NOT A FACT` showing scope and time implications, plus `Choose` and `Write my own`. Choosing marks the field Confirmed with source `Client choice` and a green `CHOSEN BY CLIENT` indicator. Each fork also becomes a multiple-choice client question.
2. **Proof Lock** — Deterministic whitespace-normalized substring verification checks every Confirmed quote against the source text. Unverified claims are downgraded to Unclear with `"Quote could not be verified"`. The calm `VERIFIED X/Y QUOTES` badge includes a tooltip explaining that verification proves the wording exists verbatim — not that the interpretation is correct, so the human reviewer still decides.
3. **Reply Loop** — Paste the client's follow-up message to compare previous information vs. new reply, apply verified newly confirmed updates, and surface contradictions (e.g., `5 pages` vs. `single page`, conflicting budgets/dates/platforms) flagged `Needs your decision` with explicit `Resolve` buttons. Never auto-resolves.

---

## Architecture

```mermaid
flowchart LR
  UI["Browser UI (Next.js App Router)"] -->|"POST /api/analyze"| API["Guard & Router (Zod, 6k limit, 20s timeout, rate limit)"]
  API -->|"Delimited untrusted data"| LLM["LLM Provider Adapter (Gemini / Anthropic / OpenAI)"]
  LLM -->|"Strict JSON (1 retry)"| LOCK["Zod Validator + Proof Lock (Exact-quote substring check)"]
  API -->|"No key / rate limit"| OFF["Offline Fallback Engine (50+ vague terms + regex)"]
  LLM -->|"Timeout / error / bad JSON"| OFF
  OFF --> LOCK
  LOCK -->|"Verified AnalysisResult"| UI
```

- **Prompt-injection hardening**: Client text is wrapped strictly inside `<client_request_data>...</client_request_data>` delimiters and treated as untrusted data. Known override phrases are flagged and ignored in both LLM and offline paths.
- **No content logging or server storage**: `/api/analyze` does not log or persist client request text.
- **Offline fallback badge**: When no key is configured, rate limits trigger, or an LLM times out / returns invalid JSON, the app completes seamlessly in `Offline mode` rather than showing a blank error.

---

## Setup & Environment Variables

### Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The app works fully in **Offline mode** with all env vars left empty.

### Environment variables (see `.env.example`)

| Variable | Required | Description |
|---|---|---|
| `LLM_PROVIDER` | Optional | Explicit provider: `gemini`, `anthropic`, or `openai`. Leave blank to auto-select the first configured key. |
| `GEMINI_API_KEY` | Optional | Google Gemini API key (server-side only). |
| `GEMINI_MODEL` | Optional | Override default Gemini model (`gemini-2.5-flash`). |
| `ANTHROPIC_API_KEY` | Optional | Anthropic Claude API key (server-side only). |
| `ANTHROPIC_MODEL` | Optional | Override default Anthropic model (`claude-3-5-sonnet-latest`). |
| `OPENAI_API_KEY` | Optional | OpenAI API key (server-side only). |
| `OPENAI_MODEL` | Optional | Override default OpenAI model (`gpt-4o-mini`). |
| `RATE_LIMIT_PER_MIN` | Optional | Requests per minute per IP (default `20`). |

### Quality gate commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

---

## AI & Tools Disclosure

We explicitly disclose all AI services and coding tools used in building BriefReady:

- **Optional runtime LLM API**: BriefReady includes a small server-side provider interface (`src/lib/llm/`) supporting **Google Gemini**, **Anthropic Claude**, and **OpenAI** to extract structured JSON briefs, vague terms, and client questions. No key is committed to the repository; the app runs deterministically offline when no key is set.
- **AI coding tools**: An AI coding assistant (Gemini) was used during development to help architect, write, refactor, test, and polish the codebase, copy, and SVG diagrams. All logic, safety guards, and rendered screens were verified through automated tests, builds, and visual screenshot inspection.
- **Stack**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Zod v4, Vitest, inline SVG icons/diagrams, Google Fonts via `next/font`.

---

## Testing Evidence

### Automated unit & fixture suite (`npm test` — Vitest v5)
**5 test files · 37 tests passed**

| Suite | Coverage |
|---|---|
| `normalize.test.ts` (5 tests) | Whitespace/curly-quote normalization, verbatim quote verification, fabricated quote rejection, Proof Lock downgrade behavior |
| `offline-engine.test.ts` (4 tests) | All 9 fields across 6 workspace samples with 100% verified quotes, prompt-injection neutralization, contradiction detection, vague vs. well-specified scoring |
| `readiness.test.ts` (3 tests) | `Not ready to quote` / `Almost ready` / `Ready to start` thresholds, 9-segment invariant |
| `reply-engine.test.ts` (4 tests) | Verified reply extraction, scope/budget contradiction detection (`resolved === false` invariant), matching value non-conflict |
| `fixtures.test.ts` (21 tests) | **20 fixture requests** spanning clear, vague, contradictory, prompt-injection, very short, very long, and non-English inputs validated against Zod `AnalysisResultSchema` + Proof Lock invariants |

### Manual / Headless CDP Verification
- **API smoke test** (`POST /api/analyze` against production build):
  - Valid brief → HTTP `200`, `engine: "offline"`, `9` fields, `10/10` quotes verified.
  - Prompt-injection payload → HTTP `200`, `promptInjectionDetected: true`, zero injected output.
  - Empty payload → HTTP `400` Zod validation error.
- **Responsive overflow & console error audit** via Chrome DevTools Protocol across `360, 390, 768, 1024, 1440, 1920px` on `/`, `/app?sample=vague-website`, and `/how-it-works`:
  - `0` runtime console exceptions (`CONSOLE_ERRORS=0`).
  - Zero horizontal scroll across all tested widths (also caught and fixed an unlayered `.br-btn-*` CSS override and an Architecture SVG arrow overlap via visual screenshot review).

---

## Known Limitations

- The deterministic offline engine is strongest on English briefs; non-English requests stay conservative and leave uncertain details marked `Unclear` or `Missing` rather than guessing.
- Proof Lock proves **exact quote presence** (whitespace-normalized substring match), not semantic interpretation accuracy — human review remains essential.
- Rate limiting uses in-memory per-instance state suitable for hackathon traffic without external Redis.
- Automated Lighthouse scoring was not executed inside the local headless environment; semantic landmarks, skip link, visible 2px focus rings, keyboard tab navigation, `aria-live` toasts, focus-trapped modal, WCAG AA contrast tokens, and reduced-motion rules are built in and verified manually.

## Roadmap

- Multi-language offline vague-term lexicons and locale-aware currency/date parsers.
- Read-only shareable client sign-off links allowing clients to click Interpretation Forks directly.
- Multi-round Reply Loop revision history and side-by-side brief snapshots.
- Optional Playwright E2E and Lighthouse CI workflow checks on GitHub Actions.

---

## Team — CodeVortex

| Member | Role & Contribution |
|---|---|
| Reshma K N (`reshma-kn1805`) | Project lead — repository setup, product architecture, BriefReady workspace UX, Proof Lock, Interpretation Forks, Reply Loop, testing & deployment |
| *Add teammate name(s)* | *Add specific Round 2 contribution(s) before final submission* |
