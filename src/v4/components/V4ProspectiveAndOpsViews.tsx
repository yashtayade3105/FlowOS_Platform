/** Prospective Capture Monitoring & System Health / Telemetry / Audit Dashboard Views. */
import { Activity, Clock3, LockKeyhole, ShieldCheck } from "lucide-react";
import { num } from "../../../model";
import type {
  V4AuditStatus,
  V4GovernanceResponse,
  V4Health,
  V4ProspectiveStatus,
  V4Readiness,
  V4TelemetryResponse,
  V4Version,
} from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

export function V4ProspectiveMonitorView({
  operatorKey,
  refreshToken,
}: {
  operatorKey: string;
  refreshToken: number;
}) {
  const prospRes = useV4Resource<V4ProspectiveStatus>("v4-prospective-status", {}, true, operatorKey, refreshToken);

  if (prospRes.loading && !prospRes.data) return <V4LoadingBlock label="Checking prospective capture status…" />;
  if (prospRes.error) return <V4ErrorNotice title="Prospective status unavailable" error={prospRes.error} errorCode={prospRes.errorCode} />;

  const p = prospRes.data!;
  const progressPct = Math.min(100, (p.mature_sessions / Math.max(1, p.min_mature_sessions_required)) * 100);

  return (
    <>
      <div className="notice warning">
        <LockKeyhole size={19} />
        <div>
          <strong>Prospective Outcomes Strictly Sealed (<code>outcomes_exposed={String(p.outcomes_exposed)}</code>)</strong>
          <p>
            Read-only operational monitoring only. Frontend cannot modify the official append-only ledger or backfill missed sessions.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat">
          <div className="stat-top"><span>Collection Status</span><span className="stat-icon teal"><Activity size={17} /></span></div>
          <div className="stat-value policy-text">{p.status}</div>
          <div className="stat-sub">Anchor Date: {p.anchor_date}</div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Mature Sessions</span><span className="stat-icon blue"><Clock3 size={17} /></span></div>
          <div className="stat-value">{p.mature_sessions} / {p.min_mature_sessions_required}</div>
          <div className="stat-sub">Collected Entries: {p.collected_entries} · Horizon: {p.horizon_sessions}d</div>
          <div className="stat-visual" style={{ position: "static", width: "100%", marginTop: "8px", height: "auto" }}>
            <span className="mini-ratio"><i style={{ width: `${progressPct}%` }} /></span>
          </div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Frozen Shadow Model</span><span className="stat-icon violet"><ShieldCheck size={17} /></span></div>
          <div className="stat-value policy-text">{p.frozen_model_verified ? "VERIFIED" : "UNVERIFIED"}</div>
          <div className="stat-sub">{p.frozen_model_id}</div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Ledger Integrity</span><span className="stat-icon amber"><LockKeyhole size={17} /></span></div>
          <div className="stat-value policy-text">{p.ledger_integrity_valid ? "INTACT" : "PENDING"}</div>
          <div className="stat-sub">Outcomes Exposed: False · Live Weight: 0.0</div>
        </div>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Frozen Prospective Validation Protocol Details</h2>
            <p>Read from <code>GET /api/v4/prospective/status</code></p>
          </div>
        </div>
        <div className="health-list">
          <div><span>Frozen Russell Shadow Model</span><strong>{p.frozen_model_id}</strong></div>
          <div><span>Frozen Artifact SHA-256</span><code className="hash-value">{p.frozen_model_sha256}</code></div>
          <div><span>Official Captured / Pending Maturity</span><strong>{p.official_captured_sessions ?? p.collected_entries} captured · {p.pending_outcome_maturity_sessions ?? 0} pending maturity</strong></div>
          <div><span>Missed Official Sessions (Zero Backfill)</span><strong>{p.missed_sessions_count ?? 0}{(p.missed_sessions?.length ? ` (${p.missed_sessions.join(", ")})` : "")}</strong></div>
          <div><span>Next Eligible Capture Window</span><strong>{p.next_eligible_capture?.target_session ?? "—"} &rarr; entry {p.next_eligible_capture?.entry_session ?? "—"}</strong></div>
          <div><span>Required Mature Forward Sessions</span><strong>{p.mature_sessions} / {p.min_mature_sessions_required}</strong></div>
          <div><span>Ledger Integrity Valid</span><span className={"badge " + (p.ledger_integrity_valid ? "positive" : "warning")}>{String(p.ledger_integrity_valid ?? "UNVERIFIED")}</span></div>
          <div><span>Outcomes Exposed to UI</span><span className="badge positive">FALSE (Sealed)</span></div>
        </div>
      </section>
    </>
  );
}

export function V4SystemHealthAuditView({
  operatorKey,
  refreshToken,
}: {
  operatorKey: string;
  refreshToken: number;
}) {
  const healthRes = useV4Resource<V4Health>("v4-health", {}, true, operatorKey, refreshToken);
  const readyRes = useV4Resource<V4Readiness>("v4-readiness", {}, true, operatorKey, refreshToken);
  const verRes = useV4Resource<V4Version>("v4-version", {}, true, operatorKey, refreshToken);
  const govRes = useV4Resource<V4GovernanceResponse>("v4-governance", {}, true, operatorKey, refreshToken);
  const telemRes = useV4Resource<V4TelemetryResponse>("v4-telemetry", {}, true, operatorKey, refreshToken);
  const auditRes = useV4Resource<V4AuditStatus>("v4-audit-status", {}, true, operatorKey, refreshToken);
  const accRes = useV4Resource<{
    release_version: string;
    overall_verdict: string;
    engineering_acceptance: string;
    operational_acceptance: string;
    security_acceptance: string;
    native_deployment_acceptance: string;
    container_deployment_acceptance: string;
    scientific_validation_status: string;
    pit_certification_status: string;
    prospective_validation_status: string;
    production_eligibility: false;
    gates_passed: number;
    gates_total: number;
    pit_blockers: string[];
  }>("v4-ops-acceptance", {}, true, operatorKey, refreshToken);

  if (healthRes.loading && !healthRes.data) return <V4LoadingBlock label="Inspecting V4 backend health, telemetry & Phase 20A audit…" />;

  const h = healthRes.data;
  const t = telemRes.data?.telemetry;
  const a = auditRes.data;
  const acc = accRes.data;

  return (
    <>
      <div className="notice">
        <ShieldCheck size={19} />
        <div>
          <strong>Operational Health Is Not Predictive or Production Validation</strong>
          <p>
            <code>operational_health_is_not_predictive_validation=true</code>. Healthy HTTP latency &amp; SQLite availability never override <code>pit_certified=false</code> or <code>production_eligible=false</code>.
          </p>
        </div>
      </div>

      {healthRes.error && <V4ErrorNotice title="Backend Health Unavailable" error={healthRes.error} errorCode={healthRes.errorCode} />}
      {telemRes.error && <V4ErrorNotice title="Ops Telemetry Scope Notice" error={telemRes.error} errorCode={telemRes.errorCode} />}
      {auditRes.error && <V4ErrorNotice title="Ops Audit Status Notice" error={auditRes.error} errorCode={auditRes.errorCode} />}

      <div className="stats-grid">
        <div className="stat">
          <div className="stat-top"><span>Backend API Status</span></div>
          <div className="stat-value policy-text">{h?.status ?? "UNAVAILABLE"}</div>
          <div className="stat-sub">Version: {verRes.data?.api_version ?? "—"} · Ready: {String(readyRes.data?.ready ?? false)}</div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Registry Integrity</span></div>
          <div className="stat-value policy-text">{h?.sqlite_integrity_check ?? "—"}</div>
          <div className="stat-sub">Cached Models: {h?.cache.current_entries ?? 0} / {h?.cache.max_entries ?? 8}</div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Phase 20A Audit</span></div>
          <div className="stat-value policy-text">{a?.status ?? "—"}</div>
          <div className="stat-sub">Gates Passed: {a?.gates_passed ?? "—"} / {a?.gates_total ?? "—"}</div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Latency P95 / RSS</span></div>
          <div className="stat-value policy-text">{t ? `${num(t.latency_ms.p95_ms, 1)} ms` : "—"}</div>
          <div className="stat-sub">RSS: {t ? `${num(t.process_rss_mb, 1)} MB` : "—"} · Errors: {t ? t.errors_total : "—"}</div>
        </div>
      </div>

      {t && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Live Operational Telemetry (<code>GET /api/v4/telemetry</code>)</h2>
              <p>{num(t.requests_total)} requests observed · Error rate {(t.error_rate * 100).toFixed(2)}%</p>
            </div>
          </div>
          <div className="health-list">
            <div><span>Latency Percentiles (ms)</span><strong>P50={num(t.latency_ms.p50_ms, 2)} · P95={num(t.latency_ms.p95_ms, 2)} · P99={num(t.latency_ms.p99_ms, 2)}</strong></div>
            <div><span>Model Cache Hits / Misses</span><strong>{t.counters.cache_hits ?? 0} hits / {t.counters.cache_misses ?? 0} misses</strong></div>
            <div><span>Rejections (Auth / Invalid Input / Stale)</span><strong>Auth={t.counters.auth_failures ?? 0} · Input={t.counters.invalid_input_rejections ?? 0} · Stale={t.counters.stale_data_rejections ?? 0}</strong></div>
            <div><span>Integrity &amp; Governance Violations</span><strong>Integrity={t.counters.integrity_failures ?? 0} · Gov={t.counters.governance_violations ?? 0}</strong></div>
          </div>
        </section>
      )}

      {acc && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Final Project Acceptance (Phase 30 — <code>{acc.release_version}</code>)</h2>
              <p>Overall Verdict: <strong>{acc.overall_verdict}</strong> · Gates: {acc.gates_passed} / {acc.gates_total} · Engineering completion is kept strictly separate from scientific validation.</p>
            </div>
            <span className="badge neutral">SHADOW_ONLY</span>
          </div>
          <div className="health-list">
            <div><span>Engineering Acceptance</span><strong>{acc.engineering_acceptance}</strong></div>
            <div><span>Operational Acceptance</span><strong>{acc.operational_acceptance}</strong></div>
            <div><span>Security Acceptance</span><strong>{acc.security_acceptance}</strong></div>
            <div><span>Native / Container Deployment</span><strong>{acc.native_deployment_acceptance} · {acc.container_deployment_acceptance}</strong></div>
            <div><span>Scientific Validation</span><strong>{acc.scientific_validation_status}</strong></div>
            <div><span>PIT Certification</span><strong>{acc.pit_certification_status}</strong></div>
            <div><span>Prospective Validation</span><strong>{acc.prospective_validation_status}</strong></div>
            <div><span>Production Eligibility</span><strong>{String(acc.production_eligibility)}</strong></div>
          </div>
          {acc.pit_blockers?.length > 0 && (
            <div className="muted" style={{ marginTop: "0.75rem", fontSize: "0.82rem" }}>
              Open PIT Blockers: {acc.pit_blockers.join(" · ")}
            </div>
          )}
        </section>
      )}

      {govRes.data && (
        <section className="panel">
          <div className="panel-heading"><div><h2>Enforced Platform Governance Restrictions</h2></div></div>
          <div className="health-list">
            {govRes.data.restrictions.map((r) => (
              <div key={r}><span>{r}</span><span className="badge neutral">ENFORCED</span></div>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
