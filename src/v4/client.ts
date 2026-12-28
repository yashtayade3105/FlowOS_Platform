/** Browser API client calling local Next.js /api/v4 BFF exclusively (zero credential exposure). */
import { validateV4Response, type V4Operation } from "./contracts";

const CACHE_TTL_MS = 15_000;
const _readCache = new Map<string, { data: unknown; expiresAt: number }>();

export function invalidateV4Cache(): void {
  _readCache.clear();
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
  const q = new URLSearchParams({ op });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && String(v).trim() !== "") q.set(k, String(v));
  }
  const cacheKey = q.toString();
  if (!options.bypassCache && op !== "v4-telemetry") {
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
      const res = await fetch("/api/v4?" + cacheKey, {
        method: "GET",
        headers,
        cache: "no-store",
        signal: options.signal,
      });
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
      if (op !== "v4-telemetry") {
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
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.operatorKey) headers["X-FlowOS-Operator-Key"] = options.operatorKey;
  const res = await fetch("/api/v4?" + new URLSearchParams({ op }).toString(), {
    method: "POST",
    headers,
    body: JSON.stringify(body),
    cache: "no-store",
    signal: options.signal,
  });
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
