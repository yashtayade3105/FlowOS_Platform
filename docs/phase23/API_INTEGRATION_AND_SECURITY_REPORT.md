# Phase 23 API Integration & Security Audit Report

## 1. Endpoint Allowlist Mapping (`/api/v4?op=...`)
All 20 Phase 22 backend endpoints plus `v4-config` are routed exclusively through `src/v4/gateway_v4.ts` and `pages/api/v4.ts`:

| BFF Operation (`op`) | Upstream Method & Path | Minimum Required Scope |
|---|---|---|
| `v4-config` | Local server env metadata only | None (no secrets returned) |
| `v4-health`, `v4-readiness`, `v4-version`, `v4-governance` | `GET /api/v4/{health,readiness,version,governance}` | `read` |
| `v4-prospective-status` | `GET /api/v4/prospective/status` | `read` |
| `v4-models`, `v4-model-detail`, `v4-model-versions`, `v4-model-cards`, `v4-models-compare` | `GET /api/v4/models...` | `read` |
| `v4-experiments`, `v4-experiment-detail`, `v4-research-metrics` | `GET /api/v4/{experiments...,research-metrics}` | `read` |
| `v4-datasets`, `v4-feature-schemas`, `v4-data-quality` | `GET /api/v4/{datasets,feature-schemas,data-quality}` | `read` |
| `v4-telemetry`, `v4-audit-status` | `GET /api/v4/{telemetry,audit/status}` | `ops` |
| `v4-predict`, `v4-predict-batch` | `POST /api/v4/research/{predict,predict-batch}` | `infer` |

## 2. Verified Security Controls
1. **Zero Browser Credential Exposure:** Verified statically across `.next/static/**/*.js` bundles and dynamically across live Chromium XHR/Fetch/Document traffic (`0` token occurrences detected).
2. **Loopback Upstream Enforcement:** `isLoopbackOriginUrl` rejects non-loopback hosts, embedded credentials, query strings, and non-HTTP(S) schemes before any outbound `fetch()`.
3. **Minimal Scope Resolution:** `resolveScopeToken` chooses `READ -> INFER -> OPS` priority strictly per operation scope so `GET` routes never needlessly use higher-privilege tokens when least-privilege tokens are present.
4. **Input & Traversal Validation:** Path parameters (`model_id`, `experiment_id`) require `SAFE_ID_RE` and block `..`; inference checks ticker format, `YYYY-MM-DD` date, and batch cap `1..256`.
5. **Production Operator Gate:** Unauthenticated `GET /api/v4?op=v4-models` in production `next start` mode without `X-FlowOS-Operator-Key` returned `HTTP 401`.
6. **Governance Drift Protection:** Every upstream response must pass `assertGovernanceLocked` (`policy === "SHADOW_ONLY"`, `production_eligible === false`, `selected_production_model === null`, `live_weight === 0`, `auto_promote === false`, `pit_certified === false`) before forwarding to React.
