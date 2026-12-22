# FlowOS Platform

An independent, responsive institutional quantitative research frontend for FlowOS Machine Learning Model. Built with React, Next.js and TypeScript; includes a server-side, read-only API gateway.

## ATLAS interface

ATLAS Professional is the default light institutional workspace with a contrasting navy navigation rail, optional dark appearance, responsive navigation and accessible controls. Quick search (Ctrl+K / Cmd+K) opens workspace pages, snapshot securities and common actions. From the signal explorer, use the compare icon to select up to four securities from the same book/source snapshot, then compare their model outputs side by side. Comparison selections are session-local and reset on book or source changes. Its probability curve represents the empirical percentile distribution of the currently returned scores, not historical performance. The curve and histogram use the exact selected source snapshot. No fabricated market time series is displayed.

## Workspaces

- **Overview:** ranked universe, interactive percentile curve (including 10th, 50th and 90th percentiles), calibrated probability histogram, conviction composition with tier drill-down, top signals, readiness controls, model policy and source health.
- **Signal explorer:** book selection (Growth, Value, Russell 2000), ticker search, decision filters, sorting, paging, up to four-security comparison and provenance-labelled CSV export.
- **Watchlist:** browser-local, separated by book and data mode.
- **Security inspector:** prediction breakdown, conformal set, risk vetoes, model engines, explanation drivers.
- **Model research:** load a Phase 9 development JSON report in the browser; compare AUC, Brier loss and Rank IC. Reports are not uploaded. Imported data remains available during navigation, not across reloads.
- **V4 shadow lab:** 5-, 20- and 60-session snapshots. Live allocation is always zero.
- **Risk and diagnostics:** feature drift, deployment policy, snapshot status and data health.
- **Settings:** explicit data mode, operator key, light/dark appearance.

## Quick start (Windows PowerShell)

Install Node.js 22.13+ (Node 24 LTS recommended) and Git.

```powershell
git clone https://github.com/yashtayade3105/FlowOS_Platform.git
Set-Location FlowOS_Platform
npm ci
npm run dev
```

Open http://127.0.0.1:3000. The default **Demo** mode runs without a backend and uses clearly labelled, deterministic synthetic examples. It does not show actual securities or model predictions as live results.

For an existing clean checkout, use `git pull --ff-only`, `npm ci` and `npm run dev` to update.

## Connect the existing local ML model

Start the legacy FastAPI serving application from the separate FlowOS Machine Learning Model repository, with its existing environment, artifacts, and database configured. For example, from the ML project PowerShell terminal (if the serving module is installed and configured):

```powershell
Set-Location 'E:\COMPANY_MAIN_FOLDER_ONESMARTER\COMPANY_PROJECT_1\Company_Project_V2'
& .\.venv\Scripts\python.exe -m uvicorn src.flowos_serving.app:app --host 127.0.0.1 --port 8000
```

Verify that its `/health` endpoint responds before continuing. In a separate terminal, from the frontend directory:

```powershell
Copy-Item .env.example .env.local
npm run dev
```

In **Settings**, select **Connected**. The gateway will use the configured backend at `FLOWOS_API_URL`. If backend access fails, the UI shows unavailable/error states, never synthetic replacement predictions.

Optional V4: set `FLOWOS_V4_URL` and `FLOWOS_V4_API_TOKEN` in .env.local to an independently running private V4 shadow service. The V4 token is server-only. Connected mode reads the existing legacy API and the optional V4 service; it does not train, reload, rebalance, execute trades or promote models.

## API contracts

| Gateway operation | Backend request |
| --- | --- |
| health | GET /health |
| rank | GET /rank/{book}?top_k=1000&shadow=true |
| predict | POST /predict with {ticker, book, shadow: true} |
| explain | GET /explain/{ticker}?book={book} |
| drift | GET /drift?book={book} |
| v4-health | GET /health (V4) |
| v4-shadow | GET /shadow/{5,20,60} (V4) |

Only server-configured URLs are used. Responses are validated before display. Requests time out after 30 seconds, response bodies are capped at 8 MB, and redirects are refused. Client-controlled upstream URLs are not supported. Up to 1,000 rankings per query are shown; universe counts from the backend may be larger.

## Production preparation

```powershell
npm test
npm run typecheck
npm run build
npm run start
```

Set a random 24+ character **FLOWOS_OPERATOR_KEY** in server-only environment variables to enable connected mode in a production build. Enter it in workspace settings; it is held in memory and never stored in localStorage. The development and start commands bind to loopback by default. Never expose PostgreSQL credentials or the V4 API token to the browser, GitHub or NEXT_PUBLIC variables.

For a multi-user enterprise deployment, put the gateway and private model APIs behind a trusted identity provider, mandatory TLS, RBAC, rate limits, audit logging and network restrictions. The shared operator key is a single-operator local/staging safeguard, not multi-user SSO. A hosted frontend cannot directly reach a model running on your PC's localhost. Provision a secured network path or deploy the serving backend separately first.

## Validation and boundaries

- Demo fixtures and API response validation, gateway path allowlisting, operator gating, report import gating, filtering, and CSV escaping are covered by automated tests.
- The frontend observes model output; it does not guarantee forecast accuracy. A stale-snapshot indicator uses a conservative four-calendar-day heuristic and is not an exchange-session calendar.
- V4 shadow data is never treated as production-certified or tradable.
- Real-data backend integration and independent model certification must still be run on the machine with the actual data and serving artifacts.
- No proprietary dataset, trained artifact or database credentials are included.
