# Prajwal Portfolio & Prajwal AI

> Interactive developer portfolio (**Editorial Engineering** static frontend) paired with a grounded **FastAPI + Groq** portfolio assistant and Job Description Analyzer.

Prajwal Portfolio showcases Prajwal's documented education, DTechAcademy internship (`SelloraAI`), seven main software/AI projects (`CortexAI`, `Saarthi`, `Zestro`, `AI Virtual Assistant`, `YouTube Clone`, `PixelShop`, `QuickNotes`), collaborative AWS Winter Hacks 2026 project (`WarmBridge`), certifications, achievements, and Recruiter Quick View — while keeping portfolio browsing 100% independent of AI backend availability.

---

## Architecture

- **Frontend (`frontend/`)**: Framework-free modular HTML, CSS (design tokens for Dark default & Light theme, base, responsive grid, components, accessible motion system), and ES Modules with static directory routes (`/` plus `/projects/<slug>/`, `/hackathons/warmbridge/`, `/recruiter/`, and `404.html`).
- **Canonical Data (`backend/data/profile.json` → `frontend/data/public-profile.json`)**: Single source of truth projected via [scripts/build_public_profile.py](scripts/build_public_profile.py) so private contact identifiers, credential IDs (`credential_id`), and internal `knowledge_policy` rules are omitted from public JSON assets while approved certificate verification URLs are preserved.
- **Backend (`backend/`)**: Python 3.14 FastAPI API providing grounded chat (`POST /api/chat`, `POST /api/chat/stream` plain-text streaming) and two-stage Job Description extraction, deterministic weighted alignment scoring, & comparison (`POST /api/jd/parse`, `POST /api/jd/analyze`) using Groq, Pydantic strict schemas, and PDF/DOCX/TXT parsers.

---

## Project Structure

```text
.
├── backend/
│   ├── api/
│   │   ├── chat.py                # POST /api/chat, POST /api/chat/stream
│   │   └── jd.py                  # POST /api/jd/parse, POST /api/jd/analyze
│   ├── data/
│   │   └── profile.json           # Canonical private+public profile source of truth
│   ├── models/
│   │   ├── chat.py                # ChatRequest (history max 20, message <= 4000), ChatResponse
│   │   └── jd.py                  # ParsedDocument, JDRequirements, JDAnalysis
│   ├── parsers/
│   │   ├── pdf_parser.py          # pypdf extraction (<= 50 pages)
│   │   ├── docx_parser.py         # python-docx paragraphs & tables
│   │   └── txt_parser.py          # UTF-8 text decoding
│   ├── prompts/
│   │   └── system_prompt.txt      # Grounded factual & anti-injection system instructions
│   ├── services/
│   │   ├── llm_service.py         # Groq chat client & system prompt builder
│   │   ├── jd_service.py          # Two-stage structured JD extraction & profile comparison
│   │   └── rate_limiter.py        # Process-local sliding-window rate limiter
│   └── main.py                    # FastAPI app, CORS, root & /api/health
├── frontend/
│   ├── index.html                 # Homepage entry (and SPA shell template)
│   ├── 404.html                   # Static fallback page for unknown routes
│   ├── assets/
│   │   ├── Prajwal_Resume.pdf     # Supplied master resume asset
│   │   ├── prajwal-profile.jpg    # Optimized 512x512 profile avatar
│   │   └── favicon.png            # Cropped 64x64 site favicon
│   ├── data/
│   │   └── public-profile.json    # Reproducible public projection (generated)
│   ├── styles/
│   │   ├── tokens.css             # Dark (default) & Light Editorial Engineering tokens
│   │   ├── base.css               # Base typography, blueprint grid, ambient & reduced motion
│   │   ├── layout.css             # Responsive grids, sticky header, mobile drawer, overlays
│   │   └── components.css         # Cards, diagrams, JD alignment bar, hidden-scrollbar drawer
│   ├── js/
│   │   ├── app.js                 # Bootstrap, health monitor, theme/motion, scroll-spy
│   │   ├── config.js              # Public Formspree contact endpoint configuration
│   │   ├── data.js                # Profile loader & static route resolution
│   │   ├── router.js              # History API routing & anchor handling
│   │   ├── services/
│   │   │   ├── backendHealth.js   # Continuous adaptive /api/health readiness monitor
│   │   │   ├── contactForm.js     # Formspree AJAX Fetch submission & validation
│   │   │   ├── motion.js          # IntersectionObserver reveals & reduced-motion controller
│   │   │   └── theme.js           # Dark/Light theme persistence & transition controller
│   │   ├── data/
│   │   │   └── detailConfigs.js   # Interactive architecture & WarmBridge pipeline specs
│   │   ├── components/
│   │   │   ├── shell.js           # Sticky header, theme/motion toggles, mobile drawer, footer
│   │   │   ├── ui.js              # Escaping, inline SVG icons, avatar helper, chips, toasts
│   │   │   ├── diagram.js         # Reusable interactive topology & animated connectors
│   │   │   ├── markdown.js        # Pure DOM Markdown, table fallback & URL-sanitized renderer
│   │   │   ├── commandPalette.js  # Ctrl+K / Cmd+K / mobile touch command palette
│   │   │   └── assistant.js       # Readiness-gated streaming chat, JD score card & upload
│   │   └── views/
│   │       ├── home.js
│   │       ├── projectDetail.js
│   │       ├── hackathonDetail.js
│   │       ├── recruiterView.js
│   │       └── notFound.js
│   ├── projects/<slug>/index.html # 7 clean static project entry points
│   ├── hackathons/warmbridge/index.html
│   └── recruiter/index.html
├── scripts/
│   ├── build_public_profile.py    # Generates frontend/data/public-profile.json
│   └── serve_frontend.py          # Local static server (127.0.0.1:5500) with custom 404.html handling
├── tests/                         # Deterministic unittest suite (no live Groq credits)
├── design/                        # Archived Google Stitch visual exports (read-only)
├── .env.example                   # Non-secret environment variable template
├── .gitignore
├── .python-version                # 3.14
├── pyproject.toml
└── uv.lock
```

---

## Windows Local Setup & Startup

This project targets **Python 3.14** and **`uv`**. On Windows, keep the virtual environment outside the repository using `UV_PROJECT_ENVIRONMENT` so an archived `.venv` is never overwritten.

### 1. Recreate / Sync Locked Dependencies

```powershell
$env:UV_PROJECT_ENVIRONMENT = "$env:LOCALAPPDATA\uv-envs\prajwal-ai-phase1"
uv sync --locked --python 3.14
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the repository root and set a local `GROQ_API_KEY`:

```env
GROQ_API_KEY=your_groq_api_key_here
GROQ_CHAT_MODEL=openai/gpt-oss-20b
GROQ_JD_MODEL=openai/gpt-oss-120b
CLIENT_URL=http://127.0.0.1:5500
```

Never commit `.env` or print secret keys.

### 3. Regenerate Public Profile (Whenever `backend/data/profile.json` Changes)

```powershell
$env:UV_PROJECT_ENVIRONMENT = "$env:LOCALAPPDATA\uv-envs\prajwal-ai-phase1"
uv run --locked python scripts/build_public_profile.py
```

### 4. Start the Backend (Terminal 1)

```powershell
$env:UV_PROJECT_ENVIRONMENT = "$env:LOCALAPPDATA\uv-envs\prajwal-ai-phase1"
uv run --locked uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

Backend runs at `http://127.0.0.1:8000` (health endpoint: `http://127.0.0.1:8000/api/health`).

### 5. Start the Frontend (Terminal 2)

```powershell
& "$env:LOCALAPPDATA\uv-envs\prajwal-ai-phase1\Scripts\python.exe" scripts/serve_frontend.py
```

Open `http://127.0.0.1:5500/`. This local static server serves `frontend/` on `127.0.0.1:5500` with automatic custom `404.html` responses (HTTP `404`, preserving the requested URL) for missing document routes while keeping missing static resources (`.js`, `.css`, images, JSON, PDF) as plain `404` responses. Even if Terminal 1 is stopped, all portfolio routes, interactive diagrams, Recruiter View, Command Palette, theme switching, the Formspree contact form, and Resume PDF remain functional; the assistant drawer disables AI submissions and shows a starting-up/reconnecting indicator while continuously polling `/api/health` in the background until the backend is ready.

### 6. Run Automated Regression Tests

```powershell
$env:UV_PROJECT_ENVIRONMENT = "$env:LOCALAPPDATA\uv-envs\prajwal-ai-phase1"
uv run --locked python -m unittest discover -s tests -v
```

---

## API Endpoints

| Endpoint | Method | Purpose | Limits & Error Statuses |
|---|---|---|---|
| `/` | `GET` | Basic API status check | `200` |
| `/api/health` | `GET` | Service readiness probe | `200` |
| `/api/chat` | `POST` | Non-streaming grounded chat (`ChatRequest` → `ChatResponse`) | 20 req/min/IP; msg ≤ 4,000 chars; history ≤ 20; optional `jd_context` & `conversation_summary`; `422` / `429` / `500` / `502` |
| `/api/chat/stream` | `POST` | Plain-text HTTP streaming chat (`text/plain`) | 20 req/min/IP; msg ≤ 4,000 chars; history ≤ 20; optional `jd_context` & `conversation_summary`; `422` / `429` / `500` / `502` |
| `/api/jd/parse` | `POST` | Multipart PDF/DOCX/TXT text extraction (`ParsedDocument`) | 20 req/min/IP; ≤ 10 MB; `400` / `413` / `422` / `429` |
| `/api/jd/analyze` | `POST` | 2-stage extraction & canonical profile comparison (`JDAnalysis`) | `POST`-only (`GET` returns `405`); 10 req/min/IP; ≤ 10 MB; JD ≤ 16,000 chars; note ≤ 2,000 chars; `400` / `413` / `422` / `429` / `500` / `502` / `503` / `504` |

### JD Analyzer Reliability, Deterministic Scoring & Error Mapping

- **Evidence-Based Scoring (`alignment_score` 0–100):** Stage 1 extracts structured `JDRequirements` (including `required_skills`, `preferred_skills`, `experience_requirement`, `education_requirement`, `other_requirements`). The backend deduplicates requirements and assigns weights (`experience_requirement` required = `3.0`, `required_skills` / `education_requirement` = `2.0`, `preferred_skills` / `other_requirements` = `1.0`). Stage 2 classifies each requirement ID once (`strong` = `1.0`, `partial` = `0.5`, `gap` = `0.0`), and the server deterministically computes `alignment_score = round((earned / total) * 100)` plus consistent `overall_alignment` (`strong` >= 75 without mandatory experience gap; `moderate` >= 45; `limited` < 45). Empty/unscorable JDs return `alignment_score: null`.
- **Timeouts & Retries:** `get_client()` sets explicit HTTP timeouts (`connect=10.0s`, `read=45.0s`, `write=15.0s`, `pool=10.0s`). For JD analysis, SDK auto-retries are disabled so one bounded application policy handles transient errors (`MAX_TRANSIENT_RETRIES = 2` with jittered exponential backoff and `Retry-After` checks) and token-exhaustion structured-output recovery (`1` attempt expanding Stage 1 `1400 → 2400` and Stage 2 `2000 → 3400` `max_completion_tokens`), capped at `MAX_ATTEMPTS_PER_STAGE = 3` within an `80s` backend deadline (aligned under the frontend `90s` request timeout).
- **Status Codes:** `400` (unsupported type / empty file), `413` (upload > 10 MB), `422` (signature mismatch / parse failure / non-JD / oversized text), `429` (app rate limit), `500` (configuration/auth issue), `502` (invalid/truncated provider JSON), `503` (provider connection failure, upstream `429`, or upstream `5xx`), `504` (provider timeout or analysis deadline exceeded).

### Unified Conversation Memory & JD Context Retention

- **Session-Scoped JD Retention:** Successful `/api/jd/analyze` responses return additive structured `requirements`, normalized `extracted_text` (capped at 4,000 chars), and `filename`. `assistant.js` stores `activeJdContext`, up to 3 `previousJds` summaries, recent `conversationHistory`, and deterministic `archivedTurnSummaries` from turns evicted past the 6-message verbatim window.
- **Follow-Up Propagation & Token Bounding:** Every `/api/chat` and `/api/chat/stream` request forwards optional structured `jd_context` and `conversation_summary`. `build_chat_messages()` wraps these inside a single bounded, untrusted `CONVERSATION CONTEXT DATA` `user` message (strictly separated from `role: "system"` instructions and delimiter-sanitized against prompt injection). Failed or stopped JD uploads never overwrite valid prior context, and `New Chat` wipes all history, active/previous JDs, and summaries.

---

## Deployment Preparation

### Credential Rotation (Before Go-Live)

1. Revoke any local development `GROQ_API_KEY` that may have been used during setup/testing.
2. Generate a fresh key in Groq Console and store it only as a server-side environment variable on Render (`GROQ_API_KEY`).

### Backend Deployment (Render — `https://prajwalai.onrender.com`)

A single Render Web Service blueprint is defined in [render.yaml](render.yaml).

- **Runtime / Lock:** Python 3.14 (`uv.lock` / `pyproject.toml`).
- **Build Command:** `pip install --upgrade pip && pip install .` (or `uv sync --locked` on uv-enabled images).
- **Start Command:** `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `GROQ_API_KEY` (server-side secret)
  - `GROQ_CHAT_MODEL=openai/gpt-oss-20b`
  - `GROQ_JD_MODEL=openai/gpt-oss-120b`
  - `CLIENT_URL=<exact-production-frontend-origin>` (supports comma-separated explicit origins; wildcard `*` is ignored; `http://localhost:5500` and `http://127.0.0.1:5500` remain enabled for local testing)
- **Streaming Compatibility:** `/api/chat/stream` sets `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, and `X-Accel-Buffering: no`. Do not place a buffering reverse proxy in front of `/api/chat/stream`.

### Frontend Deployment (Static Host — Root Hosting Required)

- **Publish Directory:** `frontend/` only (never publish `.env`, `.git`, `.venv`, `backend/`, `tests/`, `design/`, or `scripts/`).
- **Legacy Files Note:** `frontend/app.js` and `frontend/style.css` are unreferenced legacy v1 artifacts preserved on disk; active routes load `/js/app.js` and `/styles/*.css`. You may omit `frontend/app.js` and `frontend/style.css` from your deploy artifact if desired.
- **Root Hosting Requirement:** All HTML entry points and JS routes use root-relative paths (`/styles/...`, `/js/...`, `/assets/...`, `/data/...`). Deploy `frontend/` at a domain/subdomain root (e.g., Netlify, Vercel Static, Cloudflare Pages, or custom domain root on GitHub Pages); subdirectory hosting without base-path rewriting is not supported.
- **Custom 404 Configuration:** Static clean-directory routes (`/projects/<slug>/index.html`, `/hackathons/warmbridge/index.html`, `/recruiter/index.html`) work directly. Root-level [frontend/404.html](frontend/404.html) uses root-relative asset URLs so nested missing paths load styles, scripts, profile avatar, and theme persistence cleanly. **GitHub Pages**, **Netlify**, **Cloudflare Pages**, and **Vercel** automatically serve root `404.html` with HTTP `404` for unmatched routes; do **not** configure a global `/* -> /index.html 200` SPA catch-all rewrite, as that breaks HTTP `404` semantics. For hosts requiring an explicit error document setting (e.g., object storage / S3 / custom nginx), configure missing-document handling to serve `/404.html` with HTTP `404`.
- **Origin Binding:** Once the frontend URL is finalized, set `CLIENT_URL` on the Render backend to that exact origin (e.g., `https://prajwal.example.com`) and verify live CORS + streaming from the deployed site.

### Contact Form Setup (Formspree Free Tier — Configured)

The contact form submits directly from the static frontend using native `fetch()` + `Accept: application/json` (no visitor email client required and independent of the FastAPI/Groq backend) to the configured Formspree endpoint (`https://formspree.io/f/xyejvgke`) in [frontend/js/config.js](frontend/js/config.js), using Formspree's standard `name`, `email` (sets Reply-To), `message`, `_subject`, and `_gotcha` honeypot fields.

- **Free Plan Limits:** Up to **50 submissions/month**, 30-day dashboard history, AJAX support, and basic spam filtering.
- **First-Submission / Account Verification:** On first submission or account setup, verify any Formspree confirmation email sent to `prajwal77dwivedi@gmail.com` if prompted by Formspree.
- **Recommended Hardening:** Enable domain restrictions in Formspree's form settings once the production frontend domain is live.

---

## Known Limitations

- **Process-Local Rate Limiter:** `backend/services/rate_limiter.py` stores per-IP sliding-window timestamps in Python process memory and uses `request.client.host` directly (never trusting arbitrary `X-Forwarded-For` headers). Rate limits reset on instance restart and are per-worker; behind a trusted reverse proxy in multi-client production traffic, configure Uvicorn `--proxy-headers` scoped strictly to the platform's trusted proxy IPs.
- **Plain-Text Stream Protocol Errors:** Because `/api/chat/stream` streams raw UTF-8 text chunks after committing HTTP `200`, mid-stream provider errors cannot alter the HTTP status code and instead append a sentinel notice handled cleanly by `assistant.js`.
- **WarmBridge Payment & Inventory Scope:** Built collaboratively with Avinash Kumar Sharma for WeMakeDevs × AWS Winter Hacks 2026 (`Certificate of Participation`). Razorpay operates strictly in **Test Mode** (not live fundraising).
- **Resume Embedded Link Note:** The supplied `frontend/assets/Prajwal_Resume.pdf` remains unmodified as delivered; its embedded LeetCode annotation points to `https://leetcode.com/u/Prajwald01/`, whereas active portfolio links use the user-approved URL `https://leetcode.com/Prajwald01`.
- **Formspree Free-Tier Limits:** The Formspree free plan allows up to 50 monthly submissions and requires confirming the recipient verification email if Formspree requests first-submission activation.
- **In-Memory Session Lifetime & Groq TPM Pacing:** Conversation history, active/previous JD context, and archived summaries survive drawer close/reopen, SPA navigation, theme toggles, and temporary backend disconnects during a single page session, but intentionally reset on a full browser reload (uploaded recruiter documents are never persisted to `localStorage`). On Groq's free-tier `8,000` TPM quota for `openai/gpt-oss-20b`, rapid bursts of several consecutive chat turns right after JD analysis may occasionally trigger upstream rate limiting until the rolling minute window clears.

---

## Post-Deployment Smoke-Test Checklist

1. Open the deployed site and confirm Dark/Light theme toggle persistence across refreshes and direct route loads (`/`, `/projects/cortexai/`, `/hackathons/warmbridge/`, `/recruiter/`, `/nonexistent-page/`, `/projects/nonexistent-project/`, `/some/random/nested/path/` -> HTTP `404` + custom `404.html`).
2. Confirm profile photo avatar, favicon, 7 main project cards, `Internship Experience` (`DTechAcademy • SelloraAI`), separate `06 / Certifications & Achievements` (with all 4 verification links), separate `07 / Education` (`Netaji Subhas University`, `9.00/10.0`), and `08 / Contact` load without console errors or horizontal overflow.
3. Open `Ask Prajwal AI` before Render wakes: verify composer, Send, attachments, suggested prompts, and retry buttons remain disabled until `GET /api/health` returns `200`, and verify automatic transition to `Ready` without refreshing the browser.
4. Send a chat question, verify concise natural response with hidden scrollbar and smart scroll, and upload a synthetic JD to verify `JD Alignment: XX/100` score card and progress bar.
5. Submit one inquiry on the Contact form on the live domain, verify Formspree `200` acceptance, and confirm email receipt in `prajwal77dwivedi@gmail.com`.

---

## Contact

- **GitHub:** https://github.com/Prajwal-dev-dsa
- **LinkedIn:** https://www.linkedin.com/in/prajwald01/
- **LeetCode:** https://leetcode.com/Prajwald01
- **Email:** prajwal77dwivedi@gmail.com
