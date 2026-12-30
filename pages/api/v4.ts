/** Server-side Next.js BFF proxy forwarding allowlisted operations cleanly to http://127.0.0.1:8044/api/v4. */
import type { NextApiRequest, NextApiResponse } from "next";
import { authorized, upstreamUrl } from "../../gateway";
import { validateV4Response, type V4Operation } from "../../src/v4/contracts";
import {
  V4_OPS,
  getV4ConfigStatus,
  isLoopbackOriginUrl,
  resolveScopeToken,
  routeForV4,
  validateInferPayloadShape,
} from "../../src/v4/gateway_v4";

export const config = {
  api: {
    bodyParser: { sizeLimit: "1mb" },
    responseLimit: "10mb",
  },
};

function sanitizeErrorDetail(raw: string): string {
  return raw
    .replace(/([A-Za-z]:\\[^\s"'<>|]+|\/(?:home|Users|var|etc|app|opt|tmp)\/[^\s"'<>|]+)/gi, "[REDACTED_PATH]")
    .replace(/(postgresql:\/\/[^\s"']+|Bearer\s+[A-Za-z0-9._\-]+)/gi, "[REDACTED_CREDENTIAL]");
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Cross-Origin-Resource-Policy", "same-origin");

  for (const val of Object.values(req.query)) {
    if (Array.isArray(val)) {
      return res.status(400).json({ error: "Duplicate array query parameters are not permitted." });
    }
  }

  const op = String(req.query.op ?? "") as V4Operation;
  if (!V4_OPS.includes(op)) {
    return res.status(400).json({ error: "Unknown V4 operation" });
  }

  if (op === "v4-config") {
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return res.status(405).json({ error: "Method not allowed" });
    }
    return res.status(200).json(getV4ConfigStatus(process.env));
  }

  if (!authorized(process.env, req.headers["x-flowos-operator-key"])) {
    return res.status(401).json({ error: "Connected V4 mode requires an authorized operator key." });
  }

  let spec;
  try {
    spec = routeForV4(op, req.query);
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : "Invalid V4 request parameters." });
  }

  if (req.method !== spec.method) {
    res.setHeader("Allow", spec.method);
    return res.status(405).json({ error: `Method not allowed; expected ${spec.method}` });
  }

  const base = process.env.FLOWOS_V4_URL;
  if (!isLoopbackOriginUrl(base)) {
    return res.status(503).json({
      error: "FLOWOS_V4_URL must point to loopback backend (e.g. http://127.0.0.1:8044).",
    });
  }

  const token = resolveScopeToken(process.env, spec.scope);
  if (!token) {
    return res.status(503).json({
      error: `Missing server-side V4 token for required scope '${spec.scope}'.`,
    });
  }

  let bodyStr: string | undefined;
  if (spec.method === "POST") {
    try {
      validateInferPayloadShape(op as "v4-predict" | "v4-predict-batch", req.body);
      bodyStr = JSON.stringify(req.body);
    } catch (err) {
      return res.status(422).json({ error: err instanceof Error ? err.message : "Invalid inference body" });
    }
  }

  try {
    const normalizedBase = base!.replace(/\/api\/v4\/?$/i, "");
    const target = upstreamUrl(normalizedBase, spec.route);
    const upstream = await fetch(target, {
      method: spec.method,
      body: bodyStr,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(bodyStr ? { "Content-Type": "application/json" } : {}),
      },
      signal: AbortSignal.timeout(15000),
      redirect: "error",
      cache: "no-store",
    });

    let rawText = "";
    if (upstream.body) {
      const reader = upstream.body.getReader();
      let totalBytes = 0;
      const maxBytes = 8 * 1024 * 1024;
      const chunks: Uint8Array[] = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          return res.status(502).json({ error: "V4 backend response exceeded 8 MiB safety ceiling." });
        }
        chunks.push(value);
      }
      rawText = Buffer.concat(chunks).toString("utf8");
    } else {
      rawText = await upstream.text();
    }
    let payload: Record<string, unknown> | null = null;
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      payload = null;
    }

    if (!upstream.ok) {
      const safeDetail = sanitizeErrorDetail(
        String(
          (payload && typeof payload.message === "string" && payload.message) ||
            (payload && typeof payload.detail === "string" && payload.detail) ||
            `V4 backend returned HTTP ${upstream.status}`
        )
      );
      return res.status(upstream.status).json({
        error: safeDetail,
        error_code: payload?.error_code ?? `HTTP_${upstream.status}`,
      });
    }

    if (!payload || !validateV4Response(op, payload)) {
      return res.status(502).json({ error: "V4 backend response violated expected FlowOS contract or governance lock." });
    }
    return res.status(200).json(payload);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return res.status(isTimeout ? 504 : 502).json({
      error: isTimeout ? "V4 backend request timed out." : "Cannot reach local V4 backend at FLOWOS_V4_URL.",
    });
  }
}
