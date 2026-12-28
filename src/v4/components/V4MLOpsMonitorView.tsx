/** Enterprise MLOps Operational Dashboard Workspace (Pipeline, Drift, Prospective, Backups & Incidents). */
import { useState } from "react";
import {
  Activity,
  Archive,
  Clock3,
  Database,
  HardDrive,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { BOOK_NAMES, BOOKS, num, type Book } from "../../../model";
import type {
  V4OpsBackupsResponse,
  V4OpsDriftResponse,
  V4OpsIncidentsResponse,
  V4OpsOverviewResponse,
  V4OpsPitReadinessResponse,
  V4OpsRetrainingResponse,
} from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

type OpsTab = "health" | "drift" | "incidents" | "backups" | "retraining" | "pit";

export function V4MLOpsMonitorView({
  operatorKey,
  refreshToken,
}: {
  operatorKey: string;
  refreshToken: number;
}) {
  const [tab, setTab] = useState<OpsTab>("health");
  const [selectedBook, setSelectedBook] = useState<Book>("russell");
  const [driftWindow, setDriftWindow] = useState<"recent_live_bridge" | "retrospective_2023">("recent_live_bridge");

  const overviewRes = useV4Resource<V4OpsOverviewResponse>("v4-ops-overview", {}, true, operatorKey, refreshToken);
  const driftRes = useV4Resource<V4OpsDriftResponse>("v4-ops-drift", {}, true, operatorKey, refreshToken);
  const incRes = useV4Resource<V4OpsIncidentsResponse>("v4-ops-incidents", {}, true, operatorKey, refreshToken);
  const bkpRes = useV4Resource<V4OpsBackupsResponse>("v4-ops-backups", {}, true, operatorKey, refreshToken);
  const retRes = useV4Resource<V4OpsRetrainingResponse>("v4-ops-retraining", {}, true, operatorKey, refreshToken);
  const pitRes = useV4Resource<V4OpsPitReadinessResponse>("v4-ops-pit-readiness", {}, true, operatorKey, refreshToken);

  if (overviewRes.loading && !overviewRes.data) {
    return <V4LoadingBlock label="Loading Enterprise MLOps telemetry, drift & recovery status…" />;
  }
  if (overviewRes.error) {
    return (
      <V4ErrorNotice
        title="Enterprise MLOps Operations Scope Required"
        error={overviewRes.error}
        errorCode={overviewRes.errorCode}
      />
    );
  }

  const ov = overviewRes.data!;
  const h = (ov.health || {}) as Record<string, any>;
  const prosp = (ov.prospective || {}) as Record<string, any>;
  const pipe = (ov.pipeline || {}) as Record<string, any>;
  const arts = (ov.artifacts || {}) as Record<string, any>;
  const bkpOv = (ov.backup_and_recovery || {}) as Record<string, any>;
  const incs = ov.incidents_summary;

  const driftData = driftRes.data;
  const bookDrift = (driftData?.books?.[selectedBook] || {}) as Record<string, any>;
  const winDrift = (bookDrift?.[driftWindow] || {}) as Record<string, any>;
  const featureEntries = Object.entries((winDrift?.features || {}) as Record<string, Record<string, any>>);

  return (
    <>
      <div className="notice">
        <ShieldCheck size={19} />
        <div>
          <strong>Operational Health &amp; Monitoring Only · Strict Governance Preserved</strong>
          <p>
            Phase 24 monitors pipeline freshness, statistical drift, backup rehearsals, and prospective scheduling. All models remain <code>SHADOW_ONLY</code> with <code>production_eligible=false</code> and <code>pit_certified=false</code>.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat">
          <div className="stat-top"><span>Infrastructure &amp; PG</span><span className="stat-icon teal"><Activity size={17} /></span></div>
          <div className="stat-value policy-text">{String(ov.status || "—")}</div>
          <div className="stat-sub">
            PG Read-Only: {String(h.postgresql_warehouse?.status ?? "—")} · Disk: {num(h.disk?.free_mb ?? 0, 0)} MB free
          </div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Prospective Capture</span><span className="stat-icon blue"><Clock3 size={17} /></span></div>
          <div className="stat-value">
            {Number(prosp.mature_untouched_sessions ?? 0)} / {Number(prosp.min_mature_sessions_required ?? 120)}
          </div>
          <div className="stat-sub">
            {String(prosp.status || "WAITING")} · Scheduler: {String(prosp.scheduler?.state ?? (prosp.scheduler?.available ? "READY" : "PORTABLE"))}
          </div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Artifact Integrity</span><span className="stat-icon violet"><HardDrive size={17} /></span></div>
          <div className="stat-value policy-text">{String(arts.status || "—")}</div>
          <div className="stat-sub">
            Persisted: {Number(arts.persisted_models ?? 0)} · Quarantined: {Number(arts.quarantined_models ?? 0)} · V3: {String(arts.v3_readonly_integrity?.passed ?? "—")}
          </div>
        </div>
        <div className="stat">
          <div className="stat-top"><span>Backups &amp; Incidents</span><span className="stat-icon amber"><Archive size={17} /></span></div>
          <div className="stat-value policy-text">
            {bkpOv.status === "RESTORE_REHEARSAL_VERIFIED" ? "VERIFIED" : String(bkpOv.status || "—")}
          </div>
          <div className="stat-sub">
            {String(bkpOv.status || "—")} · Incidents: {incs?.active_incidents ?? 0} ({incs?.total_incidents ?? 0} total)
          </div>
        </div>
      </div>

      <div className="book-bar" style={{ marginBottom: "16px" }}>
        <span className="book-label">MLOps Workspace View</span>
        <div className="book-tabs" role="group" aria-label="MLOps Section" style={{ flexWrap: "wrap" }}>
          {(
            [
              ["health", "Pipeline & Scheduler"],
              ["drift", "Model & Feature Drift"],
              ["incidents", `Incidents & Alerts (${incs?.active_incidents ?? 0})`],
              ["backups", "Backup & Restore"],
              ["retraining", "Retraining Governance"],
              ["pit", "PIT Readiness (ACQ-01..04)"],
            ] as [OpsTab, string][]
          ).map(([id, label]) => (
            <button key={id} className={tab === id ? "active" : ""} aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "health" && (
        <div className="bottom-grid">
          <section className="panel">
            <div className="panel-heading">
              <div>
                <h2>Pipeline &amp; Warehouse Readiness</h2>
                <p>Status: <code>{String(pipe.pipeline_status ?? "—")}</code> · Snapshot: <code>{String(ov.generated_at_utc ?? "—")}</code></p>
              </div>
            </div>
            <div className="health-list">
              <div>
                <span>SQLite Registry Quick Check</span>
                <span className="badge positive">{String(h.sqlite_registry?.sqlite_integrity_check ?? "—")}</span>
              </div>
              <div>
                <span>Read-Only PostgreSQL Probe</span>
                <span className={"badge " + (h.postgresql_warehouse?.reachable ? "positive" : "warning")}>
                  {String(h.postgresql_warehouse?.status ?? "UNAVAILABLE")} ({String(h.postgresql_warehouse?.latency_ms ?? "—")} ms)
                </span>
              </div>
              <div>
                <span>Immutable Phase 11A Benchmark Archive</span>
                <span className={"badge " + (pipe.immutable_benchmark_archive?.immutable_sha256_valid ? "positive" : "warning")}>
                  {pipe.immutable_benchmark_archive?.max_date ?? "—"} ({pipe.immutable_benchmark_archive?.tickers ?? 0} ETFs)
                </span>
              </div>
              <div>
                <span>ETL Sync Jobs Sampled</span>
                <strong>{String(pipe.etl_sync_state?.jobs_sampled ?? "—")} (Failed: {String(pipe.etl_sync_state?.failed_jobs ?? 0)})</strong>
              </div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-heading" style={{ flexWrap: "wrap", gap: "8px" }}>
              <div style={{ minWidth: 0 }}>
                <h2>Prospective Capture &amp; Windows Task Scheduler</h2>
                <p style={{ overflowWrap: "anywhere" }}>
                  <code>FlowOS_V4_Prospective_Shadow_Capture</code> · Zero outcomes exposed
                </p>
              </div>
              <span className="badge positive">{prosp.frozen_model_verified ? "Frozen Model SHA Verified" : "Unverified"}</span>
            </div>
            <div className="health-list">
              <div><span>Protocol Anchor Date</span><strong>{String(prosp.anchor_date ?? "2026-12-28")}</strong></div>
              <div><span>First Scheduled Capture Due</span><strong>{String(prosp.first_capture_due_ist ?? "2026-12-29T08:15:00+05:30")}</strong></div>
              <div><span>Official Captured / Mature / Missing</span><strong>{Number(prosp.official_captured_sessions ?? 0)} / {Number(prosp.mature_untouched_sessions ?? 0)} / {Number(prosp.missing_session_count ?? 0)}</strong></div>
              <div><span>Windows Scheduler Last Result</span><strong>Code {String(prosp.scheduler?.last_task_result ?? "—")} · Missed Runs: {String(prosp.scheduler?.number_of_missed_runs ?? 0)}</strong></div>
              <div><span>Next Run Time</span><strong>{String(prosp.scheduler?.next_run_time ?? "—")}</strong></div>
            </div>
          </section>
        </div>
      )}

      {tab === "drift" && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Statistical Feature &amp; Prediction Drift Monitor ({BOOK_NAMES[selectedBook]})</h2>
              <p>
                Immutable Reference SHA: <code>{String(driftData?.reference_sha256 ?? "UNAVAILABLE").slice(0, 16)}…</code> · Never inspects sealed outcomes (<code>outcome_inspection_performed=false</code>)
              </p>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <select aria-label="Select drift book" value={selectedBook} onChange={(e) => setSelectedBook(e.target.value as Book)}>
                {BOOKS.map((b) => (
                  <option key={b} value={b}>{BOOK_NAMES[b]}</option>
                ))}
              </select>
              <select aria-label="Select drift window" value={driftWindow} onChange={(e) => setDriftWindow(e.target.value as typeof driftWindow)}>
                <option value="recent_live_bridge">Recent Live Bridge (2026 Q4)</option>
                <option value="retrospective_2023">Retrospective Dev Fold (2023)</option>
              </select>
            </div>
          </div>

          {driftRes.error ? (
            <V4ErrorNotice title="Drift telemetry unavailable" error={driftRes.error} errorCode={driftRes.errorCode} />
          ) : winDrift?.status === "INCONCLUSIVE_INSUFFICIENT_SAMPLES" || winDrift?.status === "UNAVAILABLE_PG_BRIDGE" ? (
            <div className="empty">
              <RefreshCw size={22} />
              <h3>Window Status: {String(winDrift?.status)}</h3>
              <p>Insufficient observations or bridge snapshot unavailable for statistical drift testing.</p>
            </div>
          ) : (
            <>
              <div className="stats-grid" style={{ padding: "14px 18px 0" }}>
                <div className="stat">
                  <div className="stat-top"><span>Window Drift Verdict</span></div>
                  <div className="stat-value policy-text">{String(winDrift?.status ?? "—")}</div>
                  <div className="stat-sub">Window: {String(winDrift?.window ?? "—")}</div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Max Feature PSI</span></div>
                  <div className="stat-value">{num(Number(winDrift?.max_psi ?? 0), 4)}</div>
                  <div className="stat-sub">Warn &ge; 0.10 · High &ge; 0.25</div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Prediction Entropy / Std</span></div>
                  <div className="stat-value policy-text">
                    {winDrift?.prediction_monitoring?.available ? `${num(winDrift.prediction_monitoring.entropy_bits, 3)} bits` : "—"}
                  </div>
                  <div className="stat-sub">
                    Std: {winDrift?.prediction_monitoring?.available ? num(winDrift.prediction_monitoring.std_prob, 4) : "—"} · Collapse: {String(winDrift?.prediction_monitoring?.constant_prediction_collapse ?? false)}
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Market Volatility Regime</span></div>
                  <div className="stat-value policy-text">{String(winDrift?.volatility_regime_state ?? "—")}</div>
                  <div className="stat-sub">Max OOD Rate: {num(Number(winDrift?.max_ood_rate ?? 0) * 100, 2)}%</div>
                </div>
              </div>

              <div className="table-scroll" style={{ marginTop: "12px" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Feature</th>
                      <th>Samples</th>
                      <th>PSI ↓</th>
                      <th>KS Stat</th>
                      <th>FDR p-value</th>
                      <th>Wasserstein</th>
                      <th>Missing Shift</th>
                      <th>OOD Rate</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {featureEntries.map(([fname, f]) => (
                      <tr key={fname}>
                        <td><strong>{fname}</strong></td>
                        <td>{num(Number(f.n ?? 0))}</td>
                        <td>{num(Number(f.psi ?? 0), 4)}</td>
                        <td>{num(Number(f.ks_stat ?? 0), 4)}</td>
                        <td>{num(Number(f.ks_pvalue_fdr ?? 1), 4)}</td>
                        <td>{num(Number(f.wasserstein_distance ?? 0), 5)}</td>
                        <td>{num(Number(f.missing_shift ?? 0), 4)}</td>
                        <td>{num(Number(f.ood_rate ?? 0) * 100, 2)}%</td>
                        <td>
                          <span className={"badge " + (f.severity === "OK" ? "positive" : f.severity === "WARNING" ? "warning" : "danger")}>
                            {String(f.severity ?? "UNKNOWN")}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {tab === "incidents" && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Incident Lifecycle &amp; Local Alert Audit</h2>
              <p>External transmission: <code>{String(incRes.data?.external_transmission ?? false)}</code> · Local dedup &amp; rate limiting enforced</p>
            </div>
            <span className={"badge " + ((incRes.data?.active_incidents ?? 0) === 0 ? "positive" : "warning")}>
              Active: {incRes.data?.active_incidents ?? 0}
            </span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Incident ID</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Title</th>
                  <th>Summary</th>
                  <th>Occurrences</th>
                  <th>Updated (UTC)</th>
                </tr>
              </thead>
              <tbody>
                {(incRes.data?.items ?? []).map((it: any) => (
                  <tr key={String(it.incident_id)}>
                    <td><code>{String(it.incident_id)}</code></td>
                    <td><span className={"badge " + (it.severity === "CRITICAL" || it.severity === "HIGH" ? "danger" : "warning")}>{String(it.severity)}</span></td>
                    <td><span className={"badge " + (it.status === "RESOLVED" ? "positive" : "warning")}>{String(it.status)}</span></td>
                    <td><strong>{String(it.title)}</strong></td>
                    <td>{String(it.summary)}</td>
                    <td>{Number(it.occurrence_count ?? 1)}</td>
                    <td>{String(it.updated_at_utc ?? "").slice(0, 19)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!(incRes.data?.items?.length) && (
              <div className="empty">
                <ShieldCheck size={22} />
                <h3>Zero Recorded Incidents</h3>
                <p>No active or historical incidents logged in the current MLOps store.</p>
              </div>
            )}
          </div>
        </section>
      )}

      {tab === "backups" && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Versioned Registry Backups &amp; Isolated Restore Rehearsal</h2>
              <p>Latest verified snapshot: <code>{String(bkpRes.data?.latest_backup_id ?? "NONE")}</code></p>
            </div>
            <span className={"badge " + (bkpRes.data?.latest_rehearsal?.passed ? "positive" : "warning")}>
              {String(bkpRes.data?.status ?? "UNAVAILABLE")}
            </span>
          </div>
          <div className="health-list">
            <div><span>Total Retained Backups (Limit {bkpRes.data?.retention_limit ?? 5})</span><strong>{bkpRes.data?.backup_count ?? 0}</strong></div>
            <div><span>Isolated Temp Directory Rehearsal</span><strong>{String(bkpRes.data?.latest_rehearsal?.isolated_temp_rehearsal ?? false)}</strong></div>
            <div><span>Active Registry Mutated During Rehearsal</span><strong>{String(!(bkpRes.data?.latest_rehearsal?.active_db_untouched ?? true))}</strong></div>
            <div><span>Restored SQLite Integrity Check</span><span className="badge positive">{String(bkpRes.data?.latest_rehearsal?.sqlite_integrity_check ?? "—")}</span></div>
            <div><span>Table Row Counts Parity</span><strong>{String(bkpRes.data?.latest_rehearsal?.table_counts_match ?? false)}</strong></div>
          </div>
        </section>
      )}

      {tab === "retraining" && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Automated Retraining Governance Decisions</h2>
              <p>Auto-retraining enabled: <code>{String(retRes.data?.auto_retrain_enabled ?? false)}</code> · Frozen shadow protected: <code>{String(retRes.data?.frozen_shadow_model_protected ?? true)}</code></p>
            </div>
            <span className="badge warning">ADVISORY ONLY</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Book</th>
                  <th>Decision</th>
                  <th>Max PSI Observed</th>
                  <th>Model Age (Days)</th>
                  <th>Auto-Retrain</th>
                  <th>Rationale</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries((retRes.data?.books || {}) as Record<string, Record<string, any>>).map(([b, info]) => (
                  <tr key={b}>
                    <td><strong>{BOOK_NAMES[b as Book] ?? b}</strong></td>
                    <td><span className="badge warning">{String(info.decision)}</span></td>
                    <td>{num(Number(info.observed_max_psi ?? 0), 4)}</td>
                    <td>{Number(info.model_age_days_since_2023_cutoff ?? 0)}</td>
                    <td><code>false</code></td>
                    <td>{String(info.rationale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "pit" && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Point-in-Time Data Acquisition Readiness (<code>ACQ-01..ACQ-04</code>)</h2>
              <p>Warehouse freshness: <code>{String(pitRes.data?.freshness_status ?? "—")}</code> · PIT Certified: <code>false</code></p>
            </div>
            <span className="badge warning"><LockKeyhole size={12} /> PIT_CERTIFIED = FALSE</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Requirement</th>
                  <th>Status</th>
                  <th>Observed Local Evidence</th>
                  <th>Unavailable Upstream Gap</th>
                </tr>
              </thead>
              <tbody>
                {(pitRes.data?.acq_contracts ?? []).map((c: any) => (
                  <tr key={String(c.acq_id)}>
                    <td><strong>{String(c.acq_id)}</strong></td>
                    <td>{String(c.title)}</td>
                    <td><span className="badge warning">{String(c.status)}</span></td>
                    <td>{String(c.genuine_local_evidence)}</td>
                    <td>{String(c.unavailable_evidence)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: "14px 18px" }}>
            <h3 style={{ fontSize: "13px", marginBottom: "8px" }}><Database size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />Phase 25 PIT Implementation Roadmap</h3>
            <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12px", lineHeight: 1.7 }}>
              {(pitRes.data?.phase25_pit_roadmap ?? []).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
