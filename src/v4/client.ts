/** Browser API client calling local Next.js /api/v4 BFF exclusively with auth-epoch cache isolation. */
import { validateV4Response, type V4Operation } from "./contracts.ts";

const CACHE_TTL_MS = 15_000;
const _readCache = new Map<string, { data: unknown; expiresAt: number }>();

let _authEpoch = 0;
let _lastAuthFp = "anon";

/** Non-reversible FNV-1a fingerprint so cache keys isolate auth contexts without storing credentials. */
export function authContextFingerprint(operatorKey?: string): string {
  const clean = (operatorKey ?? "").trim();
  if (!clean) return "anon";
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return "op_" + (h >>> 0).toString(16).padStart(8, "0");
}

function syncAuthContext(operatorKey?: string): { epoch: number; fp: string } {
  const fp = authContextFingerprint(operatorKey);
  if (fp !== _lastAuthFp) {
    _readCache.clear();
    _authEpoch += 1;
    _lastAuthFp = fp;
  }
  return { epoch: _authEpoch, fp };
}

export function getAuthEpoch(): number {
  return _authEpoch;
}

export function invalidateV4Cache(): void {
  _readCache.clear();
  _authEpoch += 1;
}

export class V4ApiError extends Error {
  status: number;
  errorCode: string;
  constructor(message: string, status: number, errorCode = "API_ERROR") {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

export async function v4Get<T>(
  op: V4Operation,
  params: Record<string, string | number | undefined> = {},
  options: {
    operatorKey?: string;
    signal?: AbortSignal;
    bypassCache?: boolean;
    retries?: number;
  } = {}
): Promise<T> {
  const { epoch, fp } = syncAuthContext(options.operatorKey);
  const q = new URLSearchParams({ op });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== "") q.set(k, String(v));
  }
  const queryStr = q.toString();
  const cacheKey = `${fp}|${queryStr}`;
  const isUncachedTelemetry =
    op === "v4-telemetry" ||
    op === "v4-ops-incidents" ||
    op === "v4-ops-overview" ||
    op === "v4-ops-backups" ||
    op === "v4-ops-pipeline-recovery";

  if (!options.bypassCache && !isUncachedTelemetry) {
    const hit = _readCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return hit.data as T;
    }
  }

  const maxAttempts = 1 + Math.max(0, options.retries ?? 1);
  let lastErr: unknown;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const headers: Record<string, string> = {};
      if (options.operatorKey) headers["X-FlowOS-Operator-Key"] = options.operatorKey;
      const res = await fetch("/api/v4?" + queryStr, {
        method: "GET",
        headers,
        cache: "no-store",
        signal: options.signal,
      });

      if (epoch !== _authEpoch || fp !== _lastAuthFp) {
        throw new DOMException("Stale credential epoch aborted", "AbortError");
      }

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        if ((res.status === 502 || res.status === 504) && attempt + 1 < maxAttempts) {
          continue;
        }
        throw new V4ApiError(
          String(json?.error || `Request failed (${res.status})`),
          res.status,
          String(json?.error_code || `HTTP_${res.status}`)
        );
      }
      if (!validateV4Response(op, json)) {
        throw new V4ApiError("Backend response failed governance or schema verification.", 502, "CONTRACT_ERROR");
      }
      if (epoch === _authEpoch && fp === _lastAuthFp && !isUncachedTelemetry) {
        _readCache.set(cacheKey, { data: json, expiresAt: Date.now() + CACHE_TTL_MS });
      }
      return json as T;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      lastErr = err;
      if (err instanceof V4ApiError && err.status < 500) throw err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new V4ApiError("Network request failed", 502);
}

export async function v4Post<T>(
  op: "v4-predict" | "v4-predict-batch",
  body: unknown,
  options: { operatorKey?: string; signal?: AbortSignal } = {}
): Promise<T> {
  const { epoch, fp } = syncAuthContext(options.operatorKey);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.operatorKey) headers["X-FlowOS-Operator-Key"] = options.operatorKey;
  const res = await fetch("/api/v4?" + new URLSearchParams({ op }).toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
    signal: options.signal,
  });

  if (epoch !== _authEpoch || fp !== _lastAuthFp) {
    throw new DOMException("Stale credential epoch aborted", "AbortError");
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new V4ApiError(
      String(json?.error || `Inference failed (${res.status})`),
      res.status,
      String(json?.error_code || `HTTP_${res.status}`)
    );
  }
  if (!validateV4Response(op, json)) {
    throw new V4ApiError("Inference output violated governance lock or bounds.", 502, "GOVERNANCE_ERROR");
  }
  return json as T;
}
