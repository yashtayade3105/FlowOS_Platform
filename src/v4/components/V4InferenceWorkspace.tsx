/** Interactive Schema-Driven Research Inference Workspace (Single & Bounded Batch Predict). */
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, FlaskConical, Play, ShieldCheck, Zap } from "lucide-react";
import { BOOK_NAMES, num, pct, type Book } from "../../../model";
import { V4ApiError, v4Post } from "../client";
import type {
  V4BatchPredictResponse,
  V4FeatureSchemaRecord,
  V4ModelListResponse,
  V4SinglePredictResponse,
} from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

const SAMPLE_FEATURE_PRESET: Record<string, number> = {
  ret_1: 0.004,
  ret_5: 0.012,
  ret_20: 0.031,
  ret_60: 0.055,
  vol_ann_20: 0.21,
  log_adv_20: 15.8,
  excess_ret_5: 0.006,
  excess_ret_20: 0.014,
  excess_ret_60: 0.022,
};

export function V4InferenceWorkspace({
  operatorKey,
  refreshToken,
  initialModelId,
  initialVersion,
}: {
  operatorKey: string;
  refreshToken: number;
  initialModelId?: string;
  initialVersion?: string;
}) {
  const modelsRes = useV4Resource<V4ModelListResponse>("v4-models", { limit: 200 }, true, operatorKey, refreshToken);
  const schemasRes = useV4Resource<{ feature_schemas: V4FeatureSchemaRecord[] }>(
    "v4-feature-schemas",
    {},
    true,
    operatorKey,
    refreshToken
  );

  const models = modelsRes.data?.items ?? [];
  const defaultModel = useMemo(() => {
    if (initialModelId && initialVersion) {
      const hit = models.find((m) => m.model_id === initialModelId && m.version === initialVersion);
      if (hit) return hit;
    }
    return (
      models.find((m) => m.model_id === "flowos_v4/russell/xgboost_price" && m.version === "phase9-frozen-2023") ??
      models.find((m) => m.has_persisted_artifact && m.verification_status === "VERIFIED_AGAINST_TRUSTED_MANIFEST") ??
      models[0] ??
      null
    );
  }, [models, initialModelId, initialVersion]);

  const [selectedKey, setSelectedKey] = useState<string>("");
  useEffect(() => {
    if (initialModelId && initialVersion) {
      setSelectedKey(`${initialModelId}@${initialVersion}`);
    } else if (!selectedKey && defaultModel) {
      setSelectedKey(`${defaultModel.model_id}@${defaultModel.version}`);
    }
  }, [defaultModel, initialModelId, initialVersion, selectedKey]);

  const activeModel = useMemo(() => {
    return models.find((m) => `${m.model_id}@${m.version}` === selectedKey) ?? defaultModel;
  }, [models, selectedKey, defaultModel]);

  const activeSchema = useMemo(() => {
    if (!activeModel || !schemasRes.data) return null;
    return schemasRes.data.feature_schemas.find((s) => s.schema_id === activeModel.feature_schema_id) ?? null;
  }, [activeModel, schemasRes.data]);

  const [mode, setMode] = useState<"single" | "batch">("single");
  const [ticker, setTicker] = useState("CALX");
  const [sessionDate, setSessionDate] = useState("2023-12-29");
  const [obsTimestamp, setObsTimestamp] = useState("");
  const [featureInputs, setFeatureInputs] = useState<Record<string, string>>({});
  const [batchJson, setBatchJson] = useState("");

  useEffect(() => {
    if (!activeSchema) return;
    const init: Record<string, string> = {};
    for (const f of activeSchema.features) {
      init[f] = f in SAMPLE_FEATURE_PRESET ? String(SAMPLE_FEATURE_PRESET[f]) : "0.0";
    }
    setFeatureInputs(init);
    const sampleObj = [
      { ticker: "CALX", features: Object.fromEntries(activeSchema.features.map((f) => [f, Number(init[f] ?? 0)])) },
      { ticker: "IWM", features: Object.fromEntries(activeSchema.features.map((f) => [f, Number(init[f] ?? 0) * 0.5])) },
    ];
    setBatchJson(JSON.stringify(sampleObj, null, 2));
  }, [activeSchema]);

  const [inferLoading, setInferLoading] = useState(false);
  const [inferError, setInferError] = useState<{ msg: string; code: string } | null>(null);
  const [singleResult, setSingleResult] = useState<V4SinglePredictResponse | null>(null);
  const [batchResult, setBatchResult] = useState<V4BatchPredictResponse | null>(null);

  const runInference = async () => {
    if (!activeModel || !activeSchema) return;
    setInferLoading(true);
    setInferError(null);
    setSingleResult(null);
    setBatchResult(null);
    try {
      if (mode === "single") {
        const parsed: Record<string, number> = {};
        for (const col of activeSchema.features) {
          const val = Number(featureInputs[col]);
          if (!Number.isFinite(val)) {
            throw new Error(`Feature '${col}' requires a finite numeric value.`);
          }
          parsed[col] = val;
        }
        const res = await v4Post<V4SinglePredictResponse>(
          "v4-predict",
          {
            model_id: activeModel.model_id,
            version: activeModel.version,
            ticker: ticker.trim().toUpperCase(),
            session_date: sessionDate.trim(),
            features: parsed,
            ...(obsTimestamp.trim() ? { observation_timestamp: obsTimestamp.trim() } : {}),
          },
          { operatorKey }
        );
        setSingleResult(res);
      } else {
        const items = JSON.parse(batchJson);
        const res = await v4Post<V4BatchPredictResponse>(
          "v4-predict-batch",
          {
            model_id: activeModel.model_id,
            version: activeModel.version,
            session_date: sessionDate.trim(),
            items,
            ...(obsTimestamp.trim() ? { observation_timestamp: obsTimestamp.trim() } : {}),
          },
          { operatorKey }
        );
        setBatchResult(res);
      }
    } catch (err) {
      setInferError({
        msg: err instanceof Error ? err.message : "Inference failed",
        code: err instanceof V4ApiError ? err.errorCode : "CLIENT_VALIDATION_ERROR",
      });
    } finally {
      setInferLoading(false);
    }
  };

  if (modelsRes.loading || schemasRes.loading) return <V4LoadingBlock label="Loading registry models & feature schemas…" />;
  if (modelsRes.error) return <V4ErrorNotice title="Registry unavailable" error={modelsRes.error} errorCode={modelsRes.errorCode} />;

  return (
    <>
      <div className="notice">
        <ShieldCheck size={19} />
        <div>
          <strong>Verified Research Scoring Only · No Live Trading &amp; No Prospective Ledger Writes</strong>
          <p>
            Predictions resolve immutable SHA-256 verified artifacts strictly for research analysis. Non-persisted Phase 17/19 models fail closed with HTTP 503.
          </p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Research Inference Configuration</h2>
            <p>Select immutable registry version &amp; schema-ordered inputs (<code>POST /api/v4/research/predict</code>)</p>
          </div>
          <div className="chart-switch" role="group" aria-label="Inference mode">
            <button className={mode === "single" ? "active" : ""} onClick={() => setMode("single")}>
              Single Row
            </button>
            <button className={mode === "batch" ? "active" : ""} onClick={() => setMode("batch")}>
              Batch (&le; 256)
            </button>
          </div>
        </div>

        <div className="settings-body" style={{ display: "grid", gap: "14px" }}>
          <div className="filters" style={{ padding: 0 }}>
            <div style={{ flex: "2 1 320px", display: "grid", gap: "6px" }}>
              <label htmlFor="v4-model-select" className="small-note" style={{ marginTop: 0 }}>
                Model Version
              </label>
              <select
                id="v4-model-select"
                value={activeModel ? `${activeModel.model_id}@${activeModel.version}` : ""}
                onChange={(e) => {
                  setSelectedKey(e.target.value);
                  setInferError(null);
                  setSingleResult(null);
                  setBatchResult(null);
                }}
              >
                {models.map((m) => (
                  <option key={`${m.model_id}@${m.version}`} value={`${m.model_id}@${m.version}`}>
                    {m.model_id} @ {m.version} [{BOOK_NAMES[m.book as Book] ?? m.book}]{" "}
                    {m.has_persisted_artifact ? "(Verified Joblib)" : "(No Persisted Artifact -> 503)"}
                  </option>
                ))}
              </select>
            </div>
            {mode === "single" && (
              <div style={{ flex: "1 1 130px", display: "grid", gap: "6px" }}>
                <label htmlFor="v4-ticker-input" className="small-note" style={{ marginTop: 0 }}>
                  Security Ticker
                </label>
                <input
                  id="v4-ticker-input"
                  className="filter-input"
                  style={{ minWidth: 0, maxWidth: "none" }}
                  value={ticker}
                  onChange={(e) => setTicker(e.target.value)}
                />
              </div>
            )}
            <div style={{ flex: "1 1 140px", display: "grid", gap: "6px" }}>
              <label htmlFor="v4-session-input" className="small-note" style={{ marginTop: 0 }}>
                Session Date (YYYY-MM-DD)
              </label>
              <input
                id="v4-session-input"
                className="filter-input"
                style={{ minWidth: 0, maxWidth: "none" }}
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
              />
            </div>
            <div style={{ flex: "1 1 200px", display: "grid", gap: "6px" }}>
              <label htmlFor="v4-obs-input" className="small-note" style={{ marginTop: 0 }}>
                Optional Observation Timestamp (ISO)
              </label>
              <input
                id="v4-obs-input"
                placeholder="Optional (96h max staleness)"
                className="filter-input"
                style={{ minWidth: 0, maxWidth: "none" }}
                value={obsTimestamp}
                onChange={(e) => setObsTimestamp(e.target.value)}
              />
            </div>
          </div>

          {activeModel && (
            <div className="detail-grid" style={{ background: "var(--surface-2)", borderRadius: "8px", border: "1px solid var(--line)" }}>
              <div><small>Target Definition</small><strong>{activeModel.target_definition}</strong></div>
              <div><small>Horizon</small><strong>{activeModel.horizon_sessions} trading sessions</strong></div>
              <div><small>Feature Schema ({activeSchema?.feature_count ?? "?"} cols)</small><strong>{activeModel.feature_schema_id}</strong></div>
              <div><small>Artifact Availability</small><strong>{activeModel.has_persisted_artifact ? activeModel.verification_status : "NO PERSISTED BINARY (EXPECT 503)"}</strong></div>
            </div>
          )}

          {mode === "single" && activeSchema ? (
            <div>
              <p className="small-note" style={{ marginBottom: "10px" }}>
                Schema-Ordered Feature Inputs (Pre-filled with non-authoritative sample inputs only; NaN/Inf rejected):
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: "10px" }}>
                {activeSchema.features.map((feat) => (
                  <label key={feat} style={{ display: "grid", gap: "4px", fontSize: "11px" }}>
                    <span className="dim">{feat}</span>
                    <input
                      aria-label={`Feature ${feat}`}
                      type="text"
                      value={featureInputs[feat] ?? ""}
                      onChange={(e) => setFeatureInputs((prev) => ({ ...prev, [feat]: e.target.value }))}
                      style={{
                        background: "var(--surface-2)",
                        border: "1px solid var(--line)",
                        borderRadius: "6px",
                        padding: "7px 9px",
                        color: "var(--text)",
                      }}
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label htmlFor="v4-batch-json" className="small-note" style={{ display: "block", marginBottom: "6px" }}>
                Batch JSON Items (1–256 items matching schema <code>{activeSchema?.schema_id}</code>):
              </label>
              <textarea
                id="v4-batch-json"
                rows={9}
                value={batchJson}
                onChange={(e) => setBatchJson(e.target.value)}
                style={{
                  width: "100%",
                  fontFamily: "monospace",
                  fontSize: "11.5px",
                  background: "var(--surface-2)",
                  color: "var(--text)",
                  border: "1px solid var(--line)",
                  borderRadius: "8px",
                  padding: "10px",
                }}
              />
            </div>
          )}

          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <button className="btn primary" disabled={inferLoading || !activeModel} onClick={() => void runInference()}>
              <Play size={15} /> {inferLoading ? "Running Backend Inference…" : "Execute Research Inference"}
            </button>
          </div>

          {inferError && <V4ErrorNotice title="Backend Inference Rejected" error={inferError.msg} errorCode={inferError.code} />}
        </div>
      </section>

      {singleResult && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Research Inference Output · {singleResult.prediction.ticker}</h2>
              <p>
                Request <code>{singleResult.request_id}</code> · Cache <code>{singleResult.cache_hit ? "HIT" : "MISS"}</code> · Not a certified trade recommendation
              </p>
            </div>
            <span className="badge positive">{singleResult.prediction.prediction_label_only}</span>
          </div>
          <div className="stats-grid three" style={{ padding: "16px 18px 0" }}>
            <div className="stat">
              <div className="stat-top"><span>Research Probability</span><span className="stat-icon teal"><Zap size={16} /></span></div>
              <div className="stat-value">{pct(singleResult.prediction.research_probability, 2)}</div>
              <div className="stat-sub">Raw Score: {num(singleResult.prediction.raw_score, 5)}</div>
            </div>
            <div className="stat">
              <div className="stat-top"><span>Target &amp; Horizon</span><span className="stat-icon blue"><FlaskConical size={16} /></span></div>
              <div className="stat-value policy-text">{singleResult.horizon_sessions}d</div>
              <div className="stat-sub">{singleResult.target_definition}</div>
            </div>
            <div className="stat">
              <div className="stat-top"><span>Governance Lock</span><span className="stat-icon amber"><AlertTriangle size={16} /></span></div>
              <div className="stat-value policy-text">{singleResult.governance.policy}</div>
              <div className="stat-sub">Live Weight: {singleResult.governance.live_weight}% · PIT: False</div>
            </div>
          </div>
          <div className="health-list">
            <div><span>Eligibility State</span><span className="badge neutral">{singleResult.research_eligibility}</span></div>
            <div><span>Artifact SHA-256</span><code className="hash-value">{singleResult.artifact_sha256}</code></div>
            <div><span>Interval Guarantee</span><span className="dim">{String(singleResult.uncertainty_metrics?.interval_guarantee ?? "CLASSIFIER_ONLY")}</span></div>
            <div><span>Feature Order Used</span><code className="hash-value">{singleResult.feature_schema_order.join(", ")}</code></div>
          </div>
        </section>
      )}

      {batchResult && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Batch Research Results ({batchResult.batch_size} rows · {batchResult.latency_ms} ms)</h2>
              <p>Request `{batchResult.request_id}` · Target `{batchResult.target_definition}` ({batchResult.horizon_sessions}d)</p>
            </div>
            <span className="badge positive">RESEARCH_SCORE_NOT_EXECUTION_ORDER</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Ticker</th>
                  <th>Research Probability</th>
                  <th>Raw Score</th>
                  <th>Label / Governance</th>
                </tr>
              </thead>
              <tbody>
                {batchResult.predictions.map((row, idx) => (
                  <tr key={`${row.ticker}-${idx}`}>
                    <td><strong>{row.ticker}</strong></td>
                    <td>{pct(row.research_probability, 2)}</td>
                    <td>{num(row.raw_score, 5)}</td>
                    <td><span className="badge neutral">{row.prediction_label_only}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
