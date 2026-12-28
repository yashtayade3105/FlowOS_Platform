# FlowOS Platform — Phase 23 Frontend Architecture

> **Governance Lock:** `policy=SHADOW_ONLY`, `production_eligible=false`, `selected_production_model=null`, `live_weight=0.0`, `auto_promote=false`, `pit_certified=false`.

## 1. Overview & Repository Topology
- **Frontend Repository:** `FlowOS_Platform` (`next@16.2.7`, `react@19.2.6`, `typescript@5.9.3`, `lucide-react@1.17.0`)
- **Integration Branch:** `phase23/v4-backend-integration` (isolated from untouched `main` at `8ef383d2747d14bd7cc9e6a3a2e526a139dca92b`)
- **Target Backend:** Loopback-only Phase 22 FastAPI server (`http://127.0.0.1:8044/api/v4`) running in `Company_Project_V2` (`enterprise/flowos-v4` at `e4a84ee3f86c8db0755156ede803de23ca336efe`).

## 2. Three-Layer BFF Architecture
```
[Browser React Views] ──GET/POST──▶ [Next.js API BFF: /api/v4] ──Bearer Scope Token──▶ [Loopback FastAPI 127.0.0.1:8044]
  (src/v4/client.ts)                  (pages/api/v4.ts +                                (Phase 21 SQLite Registry +
   Zero Secrets                        src/v4/gateway_v4.ts)                             SHA-256 Verified Joblib Models)
```

### Core V4 Modules
- `src/v4/contracts.ts`: TypeScript domain types matching Phase 22 `openapi.json` (`4.0.0-research`), plus `assertGovernanceLocked` and `validateV4Response` runtime contract validators.
- `src/v4/gateway_v4.ts`: Allowlist of 21 `V4_OPS`, strict loopback origin validation (`127.0.0.1`, `localhost`, `[::1]`), minimal-privilege token scope resolution (`read`, `infer`, `ops`), path-traversal protection (`SAFE_ID_RE`), and inference request payload validation (`validateInferPayloadShape`).
- `pages/api/v4.ts`: Server-side Next.js BFF proxy handler enforcing `Cache-Control: no-store`, `FLOWOS_OPERATOR_KEY` gate in production, 1 MB body cap, 15s upstream timeout, `redirect: "error"`, and outgoing response contract validation.
- `src/v4/client.ts`: Client-side typed helpers (`v4Get`, `v4Post`, `invalidateV4Cache`) with short-lived 15s GET TTL cache, `AbortController` cleanup, and bounded single retry on transient `502`/`504` GET responses.

## 3. UI Workspaces & Legacy Compatibility
- **Preserved Routes & Mode:** ATLAS light/dark design system (`styles.css`), Signal Explorer, Watchlist, Settings, Report Import, and legacy V1–V3 `/api/flowos` proxy (`pages/api/flowos.ts`, `gateway.ts`) remain intact.
- **Connected V4 Views:**
  - `V4OverviewSummary.tsx`: Live KPI counters (`32` models, `29` experiments, `7` datasets / `4` schemas, `0/120` prospective sessions) and integrity indicators.
  - `V4ModelRegistryView.tsx` + `V4VisualizationPanel.tsx`: Search/filter across books, families, lifecycles, and horizons; compatible comparison (`GET /api/v4/models/compare`); model card drawer; Phase 9 retrospective metrics bar chart (`mean_year_brier`, `mean_year_auc`, `mean_year_rank_ic`).
  - `V4InferenceWorkspace.tsx`: Schema-ordered feature inputs for single (`POST /api/v4/research/predict`) and batch (`POST /api/v4/research/predict-batch`, up to 256 items) predictions. Non-persisted Phase 17/19 models surface `HTTP 503 ARTIFACT_UNAVAILABLE_NOT_PERSISTED` honestly without fabrication.
  - `V4ExperimentsView.tsx`: Search, filter, sort, pagination, and detail drawer across all 29 experiments (`966` cumulative trials reconciled, incomplete runs preserved).
  - `V4DataLineageView.tsx`: Datasets, return conventions (`CLOSE_TO_CLOSE_EX_DIVIDEND_PROXY` vs `SPLIT_ADJUSTED_PRICE_RETURN_ONLY`), schema quarantine lists, and `ACQ-01`..`ACQ-04` external PIT blockers.
  - `V4ProspectiveAndOpsViews.tsx`: Sealed `0/120` prospective collection status (`outcomes_exposed=false`), operational health/readiness/telemetry, and Phase 20A `PASS_RESEARCH_ONLY (11/11)` verdict.
