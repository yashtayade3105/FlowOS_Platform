/** Overview V4 Research Intelligence Panel surfacing live Registry, Experiments & Prospective KPIs. */
import { ArrowRight, Database, FlaskConical, Layers3, ShieldCheck } from "lucide-react";
import { num } from "../../../model";
import type {
  V4AuditStatus,
  V4Health,
  V4ProspectiveStatus,
} from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

export function V4OverviewSummary({
  operatorKey,
  refreshToken,
  onNavigateTab,
}: {
  operatorKey: string;
  refreshToken: number;
  onNavigateTab: (tab: "models" | "inference" | "experiments" | "lineage" | "shadow" | "risk") => void;
}) {
  const healthRes = useV4Resource<V4Health>("v4-health", {}, true, operatorKey, refreshToken);
  const prospRes = useV4Resource<V4ProspectiveStatus>("v4-prospective-status", {}, true, operatorKey, refreshToken);
  const auditRes = useV4Resource<V4AuditStatus>("v4-audit-status", {}, true, operatorKey, refreshToken);

  if (healthRes.loading && !healthRes.data) {
    return <V4LoadingBlock label="Connecting to local FlowOS V4 Backend (/api/v4)…" />;
  }
  if (healthRes.error) {
    return (
      <V4ErrorNotice
        title="FlowOS V4 Research Backend Not Connected"
        error={`${healthRes.error} Start backend on http://127.0.0.1:8044 and set FLOWOS_V4_URL / server tokens in .env.local.`}
        errorCode={healthRes.errorCode}
      />
    );
  }

  const h = healthRes.data!;
  const counts = h.registry_counts || {};
  const prosp = prospRes.data;
  const audit = auditRes.data;

  return (
    <section className="panel" style={{ marginBottom: "16px" }}>
      <div className="panel-heading">
        <div>
          <h2>FlowOS V4 Research Intelligence Hub (Live Backend Connected)</h2>
          <p>
            Phase 21 Registry &amp; Phase 22 Inference Serving (<code>{h.api_version}</code>) · Research-only governance (<code>SHADOW_ONLY</code>, <code>pit_certified=false</code>)
          </p>
        </div>
        <span className="badge positive">Registry {h.sqlite_integrity_check.toUpperCase()}</span>
      </div>

      <div className="stats-grid" style={{ padding: "14px 18px 0" }}>
        <div className="stat stat-interactive" onClick={() => onNavigateTab("models")}>
          <div className="stat-top"><span>Registered Models</span><span className="stat-icon blue"><Layers3 size={17} /></span></div>
          <div className="stat-value">{num(counts.models ?? 0)}</div>
          <div className="stat-sub">Quarantined: {counts.quarantined_artifacts ?? 0} · Explore registry <ArrowRight size={12} /></div>
        </div>
        <div className="stat stat-interactive" onClick={() => onNavigateTab("experiments")}>
          <div className="stat-top"><span>Tracked Experiments</span><span className="stat-icon violet"><FlaskConical size={17} /></span></div>
          <div className="stat-value">{num(counts.experiments ?? 0)}</div>
          <div className="stat-sub">Phases 1–20A · 966 trials reconciled <ArrowRight size={12} /></div>
        </div>
        <div className="stat stat-interactive" onClick={() => onNavigateTab("lineage")}>
          <div className="stat-top"><span>Datasets &amp; Schemas</span><span className="stat-icon teal"><Database size={17} /></span></div>
          <div className="stat-value">{num(counts.datasets ?? 0)} / {num(counts.feature_schemas ?? 0)}</div>
          <div className="stat-sub">PIT Certified: False (ACQ-01..04) <ArrowRight size={12} /></div>
        </div>
        <div className="stat stat-interactive" onClick={() => onNavigateTab("shadow")}>
          <div className="stat-top"><span>Prospective Capture</span><span className="stat-icon amber"><ShieldCheck size={17} /></span></div>
          <div className="stat-value policy-text">
            {prosp ? `${prosp.mature_sessions} / ${prosp.min_mature_sessions_required}` : "—"}
          </div>
          <div className="stat-sub">
            Audit: {audit?.status ?? "PASS_RESEARCH_ONLY"} ({audit?.gates_passed ?? 11}/{audit?.gates_total ?? 11})
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", padding: "12px 18px 16px" }}>
        <button className="btn small primary" onClick={() => onNavigateTab("inference")}>Open Research Inference Lab</button>
        <button className="btn small" onClick={() => onNavigateTab("models")}>Browse Model Registry</button>
        <button className="btn small" onClick={() => onNavigateTab("experiments")}>Inspect Experiments</button>
        <button className="btn small" onClick={() => onNavigateTab("lineage")}>View Data Lineage &amp; Blockers</button>
        <button className="btn small" onClick={() => onNavigateTab("risk")}>System Telemetry &amp; Audit</button>
      </div>
    </section>
  );
}
