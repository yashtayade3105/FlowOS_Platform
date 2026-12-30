/** Server-side BFF allowlist, loopback upstream check & minimal-scope token resolver for Phase 22 /api/v4. */
import { isTicker } from "../../model.ts";
import type { V4ConfigStatus, V4Operation } from "./contracts.ts";

export const V4_OPS: readonly V4Operation[] = [
  "v4-config",
  "v4-health",
  "v4-readiness",
  "v4-version",
  "v4-governance",
  "v4-telemetry",
  "v4-audit-status",
  "v4-prospective-status",
  "v4-models",
  "v4-model-detail",
  "v4-model-versions",
  "v4-model-cards",
  "v4-models-compare",
  "v4-experiments",
  "v4-experiment-detail",
  "v4-research-metrics",
  "v4-datasets",
  "v4-feature-schemas",
  "v4-data-quality",
  "v4-ops-overview",
  "v4-ops-drift",
  "v4-ops-incidents",
  "v4-ops-backups",
  "v4-ops-retraining",
  "v4-ops-pit-readiness",
  "v4-ops-pipeline-recovery",
  "v4-ops-deployment",
  "v4-ops-acceptance",
  "v4-predict",
  "v4-predict-batch",
] as const;

const MIN_TOKEN_LEN = 32;
const SAFE_ID_RE = /^[A-Za-z0-9_.\-/]{1,200}$/;

export function isLoopbackOriginUrl(rawBase: string | undefined): boolean {
  if (!rawBase) return false;
  try {
    const u = new URL(rawBase);
    if (!["http:", "https:"].includes(u.protocol)) return false;
    if (u.username || u.password || u.search || u.hash) return false;
    const host = u.hostname.toLowerCase();
    return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "[::1]";
  } catch {
    return false;
  }
}

export function resolveScopeToken(
  env: NodeJS.ProcessEnv,
  scope: "read" | "infer" | "ops"
): string | null {
  const candidatesByScope: Record<"read" | "infer" | "ops", readonly string[]> = {
    read: ["FLOWOS_V4_API_READ_TOKEN", "FLOWOS_V4_API_INFER_TOKEN", "FLOWOS_V4_API_OPS_TOKEN", "FLOWOS_V4_API_TOKEN"],
    infer: ["FLOWOS_V4_API_INFER_TOKEN", "FLOWOS_V4_API_OPS_TOKEN", "FLOWOS_V4_API_TOKEN"],
    ops: ["FLOWOS_V4_API_OPS_TOKEN", "FLOWOS_V4_API_TOKEN"],
  };
  for (const name of candidatesByScope[scope]) {
    const val = (env[name] ?? "").trim();
    if (val.length >= MIN_TOKEN_LEN) return val;
  }
  return null;
}

export function getV4ConfigStatus(env: NodeJS.ProcessEnv): V4ConfigStatus {
  const opKey = env.FLOWOS_OPERATOR_KEY ?? "";
  const hasRead = !!resolveScopeToken(env, "read");
  const hasInfer = !!resolveScopeToken(env, "infer");
  const hasOps = !!resolveScopeToken(env, "ops");
  const loopbackOk = isLoopbackOriginUrl(env.FLOWOS_V4_URL);
  return {
    v4_backend_configured: loopbackOk && (hasRead || hasInfer || hasOps),
    loopback_verified: loopbackOk,
    operator_key_required: opKey.length >= 24,
    connected_allowed: (!opKey && env.NODE_ENV === "development") || opKey.length >= 24,
    scopes_configured: {
      read: hasRead,
      infer: hasInfer,
      ops: hasOps,
    },
  };
}

function cleanParam(v: unknown, maxLen = 128): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s || s.length > maxLen) return null;
  return s;
}

function appendOpt(q: URLSearchParams, key: string, v: unknown): void {
  const s = cleanParam(v);
  if (s !== null) q.set(key, s);
}

export type UpstreamRouteSpec = {
  method: "GET" | "POST";
  route: string;
  scope: "read" | "infer" | "ops";
};

export function routeForV4(
  op: V4Operation,
  query: Record<string, unknown>
): UpstreamRouteSpec {
  switch (op) {
    case "v4-health":
      return { method: "GET", route: "/api/v4/health", scope: "read" };
    case "v4-readiness":
      return { method: "GET", route: "/api/v4/readiness", scope: "read" };
    case "v4-version":
      return { method: "GET", route: "/api/v4/version", scope: "read" };
    case "v4-governance":
      return { method: "GET", route: "/api/v4/governance", scope: "read" };
    case "v4-telemetry":
      return { method: "GET", route: "/api/v4/telemetry", scope: "ops" };
    case "v4-audit-status":
      return { method: "GET", route: "/api/v4/audit/status", scope: "ops" };
    case "v4-prospective-status":
      return { method: "GET", route: "/api/v4/prospective/status", scope: "read" };
    case "v4-models": {
      const q = new URLSearchParams();
      for (const k of ["book", "family", "status", "query", "limit", "offset"]) {
        appendOpt(q, k, query[k]);
      }
      const qs = q.toString();
      return { method: "GET", route: "/api/v4/models" + (qs ? "?" + qs : ""), scope: "read" };
    }
    case "v4-model-detail": {
      const mid = cleanParam(query.model_id, 200);
      if (!mid || !SAFE_ID_RE.test(mid) || mid.includes("..")) {
        throw new Error("Invalid model_id");
      }
      const q = new URLSearchParams();
      appendOpt(q, "version", query.version);
      const qs = q.toString();
      const encoded = mid.split("/").map(encodeURIComponent).join("/");
      return {
        method: "GET",
        route: `/api/v4/models/${encoded}${qs ? "?" + qs : ""}`,
        scope: "read",
      };
    }
    case "v4-model-versions": {
      const q = new URLSearchParams();
      for (const k of ["model_id", "book", "limit", "offset"]) appendOpt(q, k, query[k]);
      const qs = q.toString();
      return { method: "GET", route: "/api/v4/model-versions" + (qs ? "?" + qs : ""), scope: "read" };
    }
    case "v4-model-cards": {
      const q = new URLSearchParams();
      for (const k of ["model_id", "version", "limit", "offset"]) appendOpt(q, k, query[k]);
      const qs = q.toString();
      return { method: "GET", route: "/api/v4/model-cards" + (qs ? "?" + qs : ""), scope: "read" };
    }
    case "v4-models-compare": {
      const specs = cleanParam(query.specs, 600);
      if (!specs) throw new Error("Missing comparison specs");
      const q = new URLSearchParams({ specs });
      return { method: "GET", route: "/api/v4/models/compare?" + q.toString(), scope: "read" };
    }
    case "v4-experiments": {
      const q = new URLSearchParams();
      for (const k of ["phase", "status", "limit", "offset"]) appendOpt(q, k, query[k]);
      const qs = q.toString();
      return { method: "GET", route: "/api/v4/experiments" + (qs ? "?" + qs : ""), scope: "read" };
    }
    case "v4-experiment-detail": {
      const expId = cleanParam(query.experiment_id, 200);
      if (!expId || !SAFE_ID_RE.test(expId) || expId.includes("..") || expId.includes("/")) {
        throw new Error("Invalid experiment_id");
      }
      return {
        method: "GET",
        route: `/api/v4/experiments/${encodeURIComponent(expId)}`,
        scope: "read",
      };
    }
    case "v4-research-metrics":
      return { method: "GET", route: "/api/v4/research-metrics", scope: "read" };
    case "v4-datasets": {
      const q = new URLSearchParams();
      appendOpt(q, "dataset_id", query.dataset_id);
      const qs = q.toString();
      return { method: "GET", route: "/api/v4/datasets" + (qs ? "?" + qs : ""), scope: "read" };
    }
    case "v4-feature-schemas":
      return { method: "GET", route: "/api/v4/feature-schemas", scope: "read" };
    case "v4-data-quality":
      return { method: "GET", route: "/api/v4/data-quality", scope: "read" };
    case "v4-ops-overview":
      return { method: "GET", route: "/api/v4/ops/overview", scope: "ops" };
    case "v4-ops-drift":
      return { method: "GET", route: "/api/v4/ops/drift", scope: "ops" };
    case "v4-ops-incidents":
      return { method: "GET", route: "/api/v4/ops/incidents", scope: "ops" };
    case "v4-ops-backups":
      return { method: "GET", route: "/api/v4/ops/backups", scope: "ops" };
    case "v4-ops-retraining":
      return { method: "GET", route: "/api/v4/ops/retraining-governance", scope: "ops" };
    case "v4-ops-pit-readiness":
      return { method: "GET", route: "/api/v4/ops/pit-readiness", scope: "ops" };
    case "v4-ops-pipeline-recovery":
      return { method: "GET", route: "/api/v4/ops/pipeline-recovery", scope: "ops" };
    case "v4-ops-deployment":
      return { method: "GET", route: "/api/v4/ops/deployment-readiness", scope: "ops" };
    case "v4-ops-acceptance":
      return { method: "GET", route: "/api/v4/ops/acceptance", scope: "ops" };
    case "v4-predict":
      return { method: "POST", route: "/api/v4/research/predict", scope: "infer" };
    case "v4-predict-batch":
      return { method: "POST", route: "/api/v4/research/predict-batch", scope: "infer" };
    default:
      throw new Error("Unsupported V4 operation");
  }
}

export function validateInferPayloadShape(op: "v4-predict" | "v4-predict-batch", body: unknown): void {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Inference body must be a JSON object");
  }
  const obj = body as Record<string, unknown>;
  if (typeof obj.model_id !== "string" || typeof obj.version !== "string") {
    throw new Error("Missing model_id or version");
  }
  if (typeof obj.session_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(obj.session_date)) {
    throw new Error("Invalid session_date (expected YYYY-MM-DD)");
  }
  if (op === "v4-predict") {
    if (!isTicker(obj.ticker)) throw new Error("Invalid ticker symbol");
  } else {
    if (!Array.isArray(obj.items) || obj.items.length < 1 || obj.items.length > 256) {
      throw new Error("Batch items must be between 1 and 256 items");
    }
  }
}
