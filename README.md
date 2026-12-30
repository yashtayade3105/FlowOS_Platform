# FlowOS Platform

[![Frontend CI](https://github.com/yashtayade3105/FlowOS_Platform/actions/workflows/frontend_ci.yml/badge.svg?branch=phase23/v4-backend-integration)](https://github.com/yashtayade3105/FlowOS_Platform/actions/workflows/frontend_ci.yml)
[![Next.js 16.5.3](https://img.shields.io/badge/next.js-16.5.3-000000.svg)](package.json)
[![TypeScript 5.9](https://img.shields.io/badge/typescript-5.9-3178C6.svg)](tsconfig.json)
[![Governance](https://img.shields.io/badge/policy-SHADOW__ONLY-b45309.svg)](src/v4/contracts.ts)

Research intelligence frontend and server-side Backend-for-Frontend (BFF) proxy for the FlowOS quantitative ML backend (`FlowOS_Machine_Learning_Model`, branch `enterprise/flowos-v4`). Built with React 19, Next.js 16.5.3, and TypeScript.

This interface is strictly read-only and research-scoped (`SHADOW_ONLY`, `production_eligible=false`, `live_weight=0.0`, `pit_certified=false`). It exposes zero trade execution, order routing, or autonomous model-promotion controls.

---

## Architecture & Security Model

```mermaid
flowchart LR
    Browser["Operator Browser\nATLAS UI (Light / Dark)"] -->|"In-memory X-FlowOS-Operator-Key"| BFF["Next.js API Routes\n/api/v4  &  /api/flowos\n127.0.0.1:3000"]
    BFF -->|"Scoped Bearer token (R / I / O)\n15s timeout / 8 MiB cap"| V4["FastAPI V4 Backend\n127.0.0.1:8044"]
    BFF -.->|"Optional legacy V1-V3"| V3["Legacy Serving API\n127.0.0.1:8000"]
```

Enforced boundaries:

- **Zero browser token exposure:** `FLOWOS_V4_API_READ_TOKEN`, `FLOWOS_V4_API_INFER_TOKEN`, and `FLOWOS_V4_API_OPS_TOKEN` exist strictly inside server-side Next.js API routes. Never place credentials in `NEXT_PUBLIC_*`, source code, DOM, or `localStorage`.
- **Auth-epoch cache isolation:** `FLOWOS_OPERATOR_KEY` stays in memory only. Changing credentials increments the client auth epoch, clears cached GET responses, and aborts stale in-flight fetches.
- **Strict allowlisting & origin guards:** Only `29` registered V4 operations (`V4_OPS` in [`src/v4/gateway_v4.ts`](src/v4/gateway_v4.ts)) and explicit legacy operations are forwarded. Non-loopback `FLOWOS_V4_URL` values, path traversal, redirects, and duplicate array query parameters (`400`) are rejected.
- **Fail-closed response validation:** [`validateV4Response`](src/v4/contracts.ts) validates response shapes, probability bounds, sealed prospective flags (`outcomes_exposed === false`), unsigned release honesty (`signing_status === "UNSIGNED_CHECKSUM_VERIFIED_ONLY"`), and immutable governance locks before rendering. Backend failures display explicit error states and never fall back to synthetic predictions.
- **Browser & proxy headers:** [`next.config.mjs`](next.config.mjs) sets `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'none'`), `Cross-Origin-Opener-Policy: same-origin`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`. Proxy routes enforce `Cache-Control: no-store`, `CORP: same-origin`, streaming `8 MiB` response caps (`502`), and error path/credential redaction.

---

## Workspaces

| Workspace | Backend Integration | Notes |
| --- | --- | --- |
| Overview | `v4-health`, optional legacy `rank` | Live backend health, SQLite integrity, governance state, and quick navigation |
| Signal explorer / Watchlist | Optional legacy `rank`, `explain` | Book filter (`growth`, `value`, `russell`), comparison drawer (up to 4 tickers), CSV export |
| Model registry (`V4`) | `v4-models`, `v4-model-detail`, `v4-model-versions`, `v4-model-cards`, `v4-models-compare` | Filterable registry (`32` models), artifact status, schema/lineage, compatible comparisons |
| Inference lab (`V4`) | `v4-predict`, `v4-predict-batch`, `v4-feature-schemas` | Schema-driven single & bounded batch (`<= 256`) research scoring; unavailable artifacts return `503` |
| Experiments (`V4`) | `v4-experiments`, `v4-experiment-detail`, `v4-research-metrics` | Historical run tracking including unsuccessful runs and reconciliation metadata |
| Data & lineage (`V4`) | `v4-datasets`, `v4-feature-schemas`, `v4-data-quality` | Coverage, provenance, and unresolved `ACQ-01..04` PIT blockers |
| Prospective (`V4`) | `v4-prospective-status` | Frozen shadow checksum, `0 / 120` mature progress, preserved missed sessions, sealed outcomes |
| MLOps monitor (`V4`) | `v4-ops-overview`, `v4-ops-pipeline-recovery`, `v4-ops-deployment`, `v4-ops-drift`, `v4-ops-incidents`, `v4-ops-backups`, `v4-ops-retraining`, `v4-ops-pit-readiness` | 8 tabs including `Freshness & Recovery` and `Deployment & Release` (`13` gates, compat matrix, advisory status) |
| System & audit (`V4`) | `v4-health`, `v4-readiness`, `v4-version`, `v4-governance`, `v4-telemetry`, `v4-audit-status` | Operational readiness kept distinct from predictive validation |
| Report import / Settings | Local browser JSON / `v4-config` | Operator key entry (in-memory), Demo/Connected mode toggle, Light/Dark ATLAS theme |

`Demo` mode works without any backend and displays clearly labeled deterministic synthetic fixtures.

---

## Repository Layout

```text
FlowOS_Platform/
├── .github/workflows/
│   └── frontend_ci.yml             # Least-privilege CI: npm ci, typecheck, test, build, npm audit
├── pages/api/
│   ├── flowos.ts                   # Hardened legacy V1-V3 read-only BFF proxy
│   └── v4.ts                       # Hardened Phase 22-29 V4 BFF proxy (loopback, scoped auth, 8 MiB cap)
├── src/v4/
│   ├── client.ts                   # Auth-epoch isolated fetch client & abort handling
│   ├── contracts.ts                # Strictly typed V4 contracts & fail-closed runtime validators
│   ├── gateway_v4.ts               # 29-op allowlist, loopback check & minimal-scope token resolver
│   └── components/                 # Registry, Inference, Experiments, Lineage, Prospective, MLOps & Deployment views
├── tests/
│   ├── contracts.test.ts           # Legacy demo, gateway, CSV & percentile tests (7)
│   └── v4_integration.test.ts      # V4 allowlist, cache isolation, CSP, array-query & governance tests (13)
├── Dockerfile.frontend             # Multi-stage non-root production image (loopback default)
├── next.config.mjs                 # Browser CSP, COOP, clickjacking & MIME headers
└── .env.example                    # Sanitized server-side env template
```

---

## Quick Start (Windows PowerShell)

Requires Node.js `20+` (`22` used in CI) and Git.

```powershell
git clone https://github.com/yashtayade3105/FlowOS_Platform.git
Set-Location FlowOS_Platform
npm ci
Copy-Item .env.example .env.local
```

Configure server-side values in `.env.local` (never commit `.env.local`):

```env
FLOWOS_V4_URL=http://127.0.0.1:8044
FLOWOS_V4_API_READ_TOKEN=<32+ random chars>
FLOWOS_V4_API_INFER_TOKEN=<32+ random chars>
FLOWOS_V4_API_OPS_TOKEN=<32+ random chars>
FLOWOS_OPERATOR_KEY=<24+ random chars>
```

Run in development or production loopback mode:

```powershell
# Development server (http://127.0.0.1:3000)
npm run dev

# Production build & start (http://127.0.0.1:3000)
npm run typecheck
npm test
npm run build
npm run start
```

Open `http://127.0.0.1:3000`, switch to **Settings**, enter your `FLOWOS_OPERATOR_KEY`, and click **Apply connection**.

---

## Verification & CI

| Check | Command | Latest Verified Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | Exit `0` (`tsc --noEmit`) |
| Unit & contract tests | `npm test` | `20 passed, 0 failed` (`7` contracts + `13` V4 integration tests) |
| Production build | `npm run build` | Exit `0` (`next build --webpack`, Next.js `16.5.3`) |
| Dependency audit | `npm audit --json` | `0` vulnerabilities (`critical=0, high=0, moderate=0, low=0`) |
| GitHub Actions CI | [frontend_ci.yml](.github/workflows/frontend_ci.yml) | Passing (`phase23/v4-backend-integration`) |
| Live E2E (Playwright) | Executed via backend `flowos_v4.phase28` / `phase29` | All workspaces, dark/light themes, `390x844` mobile layout, `0` console/HTTP/page errors, `0` token exposure |

---

## Operational & Deployment Boundaries

- Compatibility baseline: `2026-12-30.v1` (`backend_ops=29`, `frontend_ops=29`, backend `4.0.0-research`, release `4.0.0-rc.1-research`).
- `Dockerfile.frontend` provides a multi-stage non-root image bound to `127.0.0.1:3000`; static container validation passed via backend Compose template, while full container runtime execution is not yet verified.
- `FLOWOS_OPERATOR_KEY` is a single-operator local/staging safeguard, not multi-user SSO. Hosting outside loopback requires TLS termination, an external identity provider (OIDC/MFA/RBAC), KMS secret management, centralized audit logging, and network ACLs.
- No proprietary datasets, trained weights, or API credentials are committed to this repository.
