/** Automated unit & contract security tests for Phase 23 V4 BFF integration. */
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  V4_OPS,
  isLoopbackOriginUrl,
  resolveScopeToken,
  getV4ConfigStatus,
  routeForV4,
  validateInferPayloadShape,
} from "../src/v4/gateway_v4.ts";
import { assertGovernanceLocked, validateV4Response } from "../src/v4/contracts.ts";
import type { GovernanceContract } from "../src/v4/contracts.ts";
import { authContextFingerprint, getAuthEpoch, invalidateV4Cache, v4Get } from "../src/v4/client.ts";

const LOCKED_GOV: GovernanceContract = {
  policy: "SHADOW_ONLY",
  production_eligible: false,
  selected_production_model: null,
  live_weight: 0,
  auto_promote: false,
  pit_certified: false,
};

describe("FlowOS V4 Gateway Allowlist & Loopback Security", () => {
  it("allows only registered 30 V4 operations including read-only Phase 24, 27, 29 & 30 ops", () => {
    assert.equal(V4_OPS.length, 30);
    assert.ok(V4_OPS.includes("v4-predict"));
    assert.ok(V4_OPS.includes("v4-ops-overview"));
    assert.ok(V4_OPS.includes("v4-ops-pipeline-recovery"));
    assert.ok(V4_OPS.includes("v4-ops-deployment"));
    assert.ok(V4_OPS.includes("v4-ops-acceptance"));
    assert.equal(routeForV4("v4-ops-overview", {}).scope, "ops");
    assert.equal(routeForV4("v4-ops-pipeline-recovery", {}).scope, "ops");
    assert.equal(routeForV4("v4-ops-acceptance", {}).scope, "ops");
    assert.throws(() => routeForV4("v4-promote" as never, {}), /Unsupported V4 operation/);
  });

  it("enforces strict loopback upstream origins and rejects public hosts", () => {
    assert.equal(isLoopbackOriginUrl("http://127.0.0.1:8044"), true);
    assert.equal(isLoopbackOriginUrl("http://localhost:8044"), true);
    assert.equal(isLoopbackOriginUrl("http://[::1]:8044"), true);
    assert.equal(isLoopbackOriginUrl("https://api.example.com"), false);
    assert.equal(isLoopbackOriginUrl("http://0.0.0.0:8044"), false);
    assert.equal(isLoopbackOriginUrl("http://user:pass@127.0.0.1:8044"), false);
    assert.equal(isLoopbackOriginUrl("ftp://127.0.0.1:8044"), false);
    assert.equal(isLoopbackOriginUrl(undefined), false);
  });

  it("selects minimal-privilege scoped token and enforces >=32 char length", () => {
    const env = {
      FLOWOS_V4_API_READ_TOKEN: "r".repeat(32),
      FLOWOS_V4_API_INFER_TOKEN: "i".repeat(32),
      FLOWOS_V4_API_OPS_TOKEN: "o".repeat(32),
      FLOWOS_V4_API_TOKEN: "m".repeat(32),
    } as unknown as NodeJS.ProcessEnv;

    assert.equal(resolveScopeToken(env, "read"), "r".repeat(32));
    assert.equal(resolveScopeToken(env, "infer"), "i".repeat(32));
    assert.equal(resolveScopeToken(env, "ops"), "o".repeat(32));

    const shortEnv = { FLOWOS_V4_API_READ_TOKEN: "too-short" } as unknown as NodeJS.ProcessEnv;
    assert.equal(resolveScopeToken(shortEnv, "read"), null);
  });

  it("never leaks backend tokens into getV4ConfigStatus browser status payload", () => {
    const secret = "secret-v4-token-value-with-32-plus-chars";
    const status = getV4ConfigStatus({
      NODE_ENV: "development",
      FLOWOS_V4_URL: "http://127.0.0.1:8044",
      FLOWOS_V4_API_TOKEN: secret,
    } as unknown as NodeJS.ProcessEnv);

    assert.equal(status.v4_backend_configured, true);
    assert.equal(status.loopback_verified, true);
    assert.equal(status.scopes_configured.ops, true);
    assert.equal(JSON.stringify(status).includes(secret), false);
  });

  it("rejects path traversal and malformed IDs in routeForV4", () => {
    assert.throws(() => routeForV4("v4-model-detail", { model_id: "../etc/passwd" }), /Invalid model_id/);
    assert.throws(() => routeForV4("v4-experiment-detail", { experiment_id: "exp/../../bad" }), /Invalid experiment_id/);
    assert.throws(() => routeForV4("v4-models-compare", {}), /Missing comparison specs/);

    const ok = routeForV4("v4-model-detail", { model_id: "russell/xgboost_price", version: "p09" });
    assert.equal(ok.route, "/api/v4/models/russell/xgboost_price?version=p09");
    assert.equal(ok.scope, "read");
  });

  it("validates single and batch inference request payloads strictly", () => {
    assert.doesNotThrow(() =>
      validateInferPayloadShape("v4-predict", {
        model_id: "russell/xgboost_price",
        version: "p09",
        ticker: "AAPL",
        session_date: "2026-12-24",
      })
    );
    assert.throws(
      () =>
        validateInferPayloadShape("v4-predict", {
          model_id: "russell/xgboost_price",
          version: "p09",
          ticker: "BAD TICKER!",
          session_date: "2026-12-24",
        }),
      /Invalid ticker symbol/
    );
    assert.throws(
      () =>
        validateInferPayloadShape("v4-predict", {
          model_id: "russell/xgboost_price",
          version: "p09",
          ticker: "AAPL",
          session_date: "12/24/2026",
        }),
      /Invalid session_date/
    );
    const oversized = Array.from({ length: 257 }, () => ({ ticker: "AAPL", features: {} }));
    assert.throws(
      () =>
        validateInferPayloadShape("v4-predict-batch", {
          model_id: "russell/xgboost_price",
          version: "p09",
          session_date: "2026-12-24",
          items: oversized,
        }),
      /between 1 and 256 items/
    );
  });
});

describe("FlowOS V4 Governance & Response Contract Enforcement", () => {
  it("accepts strictly locked research governance and rejects relaxed governance", () => {
    assert.equal(assertGovernanceLocked(LOCKED_GOV), true);
    assert.equal(assertGovernanceLocked({ ...LOCKED_GOV, production_eligible: true }), false);
    assert.equal(assertGovernanceLocked({ ...LOCKED_GOV, live_weight: 0.01 }), false);
    assert.equal(assertGovernanceLocked({ ...LOCKED_GOV, pit_certified: true }), false);
    assert.equal(assertGovernanceLocked({ ...LOCKED_GOV, policy: "PRODUCTION" }), false);
    assert.equal(assertGovernanceLocked({ ...LOCKED_GOV, selected_production_model: "m1" }), false);
  });

  it("validates prediction probability bounds and rejects governance drift", () => {
    const validPredict = {
      request_id: "req-1",
      governance: LOCKED_GOV,
      prediction: { research_probability: 0.54, raw_score: 0.16 },
    };
    assert.equal(validateV4Response("v4-predict", validPredict), true);
    assert.equal(
      validateV4Response("v4-predict", {
        ...validPredict,
        prediction: { research_probability: 1.2, raw_score: 0.16 },
      }),
      false
    );
    assert.equal(
      validateV4Response("v4-predict", {
        ...validPredict,
        governance: { ...LOCKED_GOV, production_eligible: true },
      }),
      false
    );
  });

  it("rejects exposed prospective outcomes or non-verified compare responses", () => {
    assert.equal(
      validateV4Response("v4-prospective-status", {
        status: "PROSPECTIVE_COLLECTION_PENDING",
        mature_sessions: 0,
        min_mature_sessions_required: 120,
        outcomes_exposed: false,
        governance: LOCKED_GOV,
      }),
      true
    );
    assert.equal(
      validateV4Response("v4-prospective-status", {
        status: "PROSPECTIVE_COLLECTION_PENDING",
        mature_sessions: 0,
        min_mature_sessions_required: 120,
        outcomes_exposed: true,
        governance: LOCKED_GOV,
      }),
      false
    );
  });

  it("isolates frontend GET cache and aborts stale responses across operator key changes", async () => {
    invalidateV4Cache();
    assert.notEqual(authContextFingerprint("operator-secret-key-a-24"), authContextFingerprint("operator-secret-key-b-24"));
    assert.equal(authContextFingerprint(""), "anon");
    assert.equal(authContextFingerprint("operator-secret-key-a-24").includes("secret"), false);

    let callCount = 0;
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      callCount += 1;
      return new Response(
        JSON.stringify({
          status: "HEALTHY",
          operational_health_is_not_predictive_validation: true,
          registry_healthy: true,
          governance: LOCKED_GOV,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }) as typeof fetch;

    try {
      const e0 = getAuthEpoch();
      await v4Get("v4-health", {}, { operatorKey: "operator-key-alpha-12345678" });
      await v4Get("v4-health", {}, { operatorKey: "operator-key-alpha-12345678" });
      assert.equal(callCount, 1);

      // Switching credential clears previous cache and forces fresh authenticated fetch
      await v4Get("v4-health", {}, { operatorKey: "operator-key-bravo-12345678" });
      assert.equal(callCount, 2);
      assert.ok(getAuthEpoch() > e0);

      // Stale in-flight promise resolving after credential change aborts rather than resolving old data
      let releaseFetch!: () => void;
      globalThis.fetch = (() =>
        new Promise<Response>((resolve) => {
          releaseFetch = () =>
            resolve(
              new Response(
                JSON.stringify({
                  status: "HEALTHY",
                  operational_health_is_not_predictive_validation: true,
                  registry_healthy: true,
                  governance: LOCKED_GOV,
                }),
                { status: 200, headers: { "Content-Type": "application/json" } }
              )
            );
        })) as typeof fetch;

      const inflight = v4Get("v4-health", {}, { operatorKey: "operator-key-bravo-12345678", bypassCache: true });
      invalidateV4Cache();
      releaseFetch();
      await assert.rejects(inflight, /Stale credential epoch aborted/);
    } finally {
      globalThis.fetch = origFetch;
      invalidateV4Cache();
    }
  });

  it("enforces fail-closed governance & sealed outcomes on v4-ops-pipeline-recovery", () => {
    const validRecovery = {
      data_freshness_status: "WAITING_FOR_MARKET_DATA",
      operational_health_is_not_predictive_validation: true,
      outcomes_exposed: false,
      freshness: { window: { target_session: "2026-12-29" } },
      governance: LOCKED_GOV,
    };
    assert.equal(validateV4Response("v4-ops-pipeline-recovery", validRecovery), true);
    assert.equal(
      validateV4Response("v4-ops-pipeline-recovery", { ...validRecovery, outcomes_exposed: true }),
      false
    );
    assert.equal(
      validateV4Response("v4-ops-pipeline-recovery", {
        ...validRecovery,
        operational_health_is_not_predictive_validation: false,
      }),
      false
    );
    assert.equal(
      validateV4Response("v4-ops-pipeline-recovery", {
        ...validRecovery,
        governance: { ...LOCKED_GOV, pit_certified: true },
      }),
      false
    );
  });

  it("enforces Phase 28 array-parameter rejection & browser CSP/COOP headers", async () => {
    assert.throws(
      () => routeForV4("v4-model-detail", { model_id: ["a", "b"], version: "v1" } as unknown as Record<string, unknown>),
      /Invalid/
    );
    const mod = (await import(new URL("../next.config.mjs", import.meta.url).href)) as {
      default: { headers: () => Promise<Array<{ headers: Array<{ key: string; value: string }> }>> };
    };
    const headerRules = await mod.default.headers();
    const hdrMap = Object.fromEntries(headerRules[0].headers.map((h) => [h.key, h.value]));
    assert.equal(hdrMap["X-Frame-Options"], "DENY");
    assert.equal(hdrMap["X-Content-Type-Options"], "nosniff");
    assert.equal(hdrMap["Cross-Origin-Opener-Policy"], "same-origin");
    assert.match(hdrMap["Content-Security-Policy"], /object-src 'none'/);
    assert.match(hdrMap["Content-Security-Policy"], /frame-ancestors 'none'/);
  });

  it("enforces fail-closed governance & unsigned checksum honesty on v4-ops-deployment", () => {
    const validDep = {
      release_version: "4.0.0-rc.1-research",
      release_channel: "RESEARCH_ONLY_CANDIDATE",
      signing_status: "UNSIGNED_CHECKSUM_VERIFIED_ONLY",
      readiness_verdict: "PASS_LOCAL_RESEARCH_DEPLOYMENT",
      gates: [],
      operational_health_is_not_predictive_validation: true,
      outcomes_exposed: false,
      production_eligible: false,
      governance: LOCKED_GOV,
    };
    assert.equal(validateV4Response("v4-ops-deployment", validDep), true);
    assert.equal(validateV4Response("v4-ops-deployment", { ...validDep, production_eligible: true }), false);
    assert.equal(validateV4Response("v4-ops-deployment", { ...validDep, outcomes_exposed: true }), false);
    assert.equal(validateV4Response("v4-ops-deployment", { ...validDep, signing_status: "SIGNED" }), false);
  });
});
