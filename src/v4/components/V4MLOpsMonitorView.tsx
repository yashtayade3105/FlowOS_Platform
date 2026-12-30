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
  V4OpsDeploymentResponse,
  V4OpsDriftResponse,
  V4OpsIncidentsResponse,
  V4OpsOverviewResponse,
  V4OpsPipelineRecoveryResponse,
  V4OpsPitReadinessResponse,
  V4OpsRetrainingResponse,
} from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

type OpsTab = "health" | "recovery" | "deployment" | "drift" | "incidents" | "backups" | "retraining" | "pit";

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
  const recRes = useV4Resource<V4OpsPipelineRecoveryResponse>("v4-ops-pipeline-recovery", {}, true, operatorKey, refreshToken);
  const depRes = useV4Resource<V4OpsDeploymentResponse>("v4-ops-deployment", {}, true, operatorKey, refreshToken);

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
  const rec = recRes.data;
  const recFresh = (rec?.freshness || {}) as Record<string, any>;
  const recWin = (recFresh.window || {}) as Record<string, any>;
  const recWh = (rec?.warehouse || {}) as Record<string, any>;
  const recSrc = (rec?.source_health || {}) as Record<string, any>;
  const recSched = (rec?.scheduler || {}) as Record<string, any>;
  const recProsp = (rec?.prospective || {}) as Record<string, any>;
  const recRca = (rec?.root_cause || {}) as Record<string, any>;
  const recExec = (rec?.recovery || {}) as Record<string, any>;
  const recInc = (rec?.incidents || {}) as Record<string, any>;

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
            {Number(recProsp.mature_untouched_sessions ?? prosp.mature_untouched_sessions ?? 0)} / {Number(recProsp.min_mature_sessions_required ?? prosp.min_mature_sessions_required ?? 120)}
          </div>
          <div className="stat-sub">
            Official: {Number(recProsp.official_captured_sessions ?? prosp.official_captured_sessions ?? 0)} · Missed: {Number(recProsp.missed_sessions_count ?? prosp.missing_session_count ?? 0)} · Pending: {Number(recProsp.pending_outcome_maturity_sessions ?? 0)}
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
              ["recovery", `Freshness & Recovery (${String(rec?.data_freshness_status ?? "—")})`],
              ["deployment", "Deployment & Release"],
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
              <div><span>Data Freshness Verdict</span><span className={"badge " + (rec?.data_freshness_status === "DATA_READY" ? "positive" : "warning")}>{String(rec?.data_freshness_status ?? "—")}</span></div>
              <div><span>Protocol Anchor Date</span><strong>{String(prosp.anchor_date ?? "2026-12-28")}</strong></div>
              <div><span>First Scheduled Capture Due</span><strong>{String(prosp.first_capture_due_ist ?? "2026-12-29T08:15:00+05:30")}</strong></div>
              <div><span>Official Captured / Pending / Mature / Missed</span><strong>{Number(recProsp.official_captured_sessions ?? prosp.official_captured_sessions ?? 0)} / {Number(recProsp.pending_outcome_maturity_sessions ?? 0)} / {Number(recProsp.mature_untouched_sessions ?? prosp.mature_untouched_sessions ?? 0)} / {Number(recProsp.missed_sessions_count ?? prosp.missing_session_count ?? 0)}</strong></div>
              <div><span>Next Eligible Capture Target</span><strong>{String(recProsp.next_eligible_capture?.target_session ?? recWin.target_session ?? "—")} &rarr; entry {String(recProsp.next_eligible_capture?.entry_session ?? recWin.entry_session ?? "—")}</strong></div>
              <div><span>Windows Scheduler Repetition</span><strong>{String(recSched.repetition_interval ?? (recSched.has_window_repetition ? "PT20M" : "NONE"))} · Gaps: {Array.isArray(recSched.identified_gaps) ? recSched.identified_gaps.length : "—"}</strong></div>
              <div><span>Windows Scheduler Last Result</span><strong>Code {String(recSched.task_info?.last_task_result ?? prosp.scheduler?.last_task_result ?? "—")} · Missed Runs: {String(recSched.task_info?.number_of_missed_runs ?? prosp.scheduler?.number_of_missed_runs ?? 0)}</strong></div>
              <div><span>Next Run Time</span><strong>{String(recSched.next_run_time ?? prosp.scheduler?.next_run_time ?? "—")}</strong></div>
            </div>
          </section>
        </div>
      )}

      {tab === "recovery" && (
        <>
          {recRes.loading && !rec ? (
            <V4LoadingBlock label="Loading Phase 27 data freshness, warehouse watermarks & isolated recovery telemetry…" />
          ) : recRes.error ? (
            <V4ErrorNotice title="Phase 27 pipeline recovery telemetry unavailable" error={recRes.error} errorCode={recRes.errorCode} />
          ) : rec ? (
            <>
              <div className="stats-grid" style={{ marginBottom: "16px" }}>
                <div className="stat">
                  <div className="stat-top"><span>Freshness Verdict</span></div>
                  <div className="stat-value policy-text">{String(rec.data_freshness_status)}</div>
                  <div className="stat-sub">Capture Ready: {String(rec.capture_ready)} · PIT Certified: {String(rec.predictive_pit_certified ?? false)}</div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Target Session &amp; Deadline</span></div>
                  <div className="stat-value policy-text">{String(recWin.target_session ?? "—")}</div>
                  <div className="stat-sub">Entry: {String(recWin.entry_session ?? "—")} · Open Window: {String(recWin.within_pre_publish_window ? "PRE_PUBLISH" : (recWin.deadline_expired ? "EXPIRED" : "ELIGIBLE"))}</div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Upstream FlowOS API</span></div>
                  <div className="stat-value policy-text">{String(recSrc.status ?? "—")}</div>
                  <div className="stat-sub">Upstream Latest: {String(recSrc.upstream_latest_date ?? "—")} · PG Eq Max: {String(recWh.watermarks?.equity_price_max ?? "—")}</div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Isolated Recovery &amp; RCA</span></div>
                  <div className="stat-value policy-text">{String(recExec.recovery_status ?? "—")}</div>
                  <div className="stat-sub">Root Cause: {String(recRca.root_cause_status ?? "—")} · Backfill: {String(recProsp.backfill_attempted ?? false)}</div>
                </div>
              </div>

              <div className="bottom-grid">
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>PostgreSQL Read-Only Watermarks &amp; Benchmark APIs</h2>
                      <p>Read-only PG probe + upstream authorized FlowOS API dates (zero DB writes)</p>
                    </div>
                    <span className={"badge " + (rec.infrastructure_reachable ? "positive" : "warning")}>
                      {rec.infrastructure_reachable ? "INFRA REACHABLE" : "PARTIAL/PORTABLE"}
                    </span>
                  </div>
                  <div className="health-list">
                    <div><span>PG Equity Price Max Date</span><strong>{String(recWh.watermarks?.equity_price_max ?? "—")}</strong></div>
                    <div><span>PG ETF / Macro / VIX Max</span><strong>{String(recWh.watermarks?.etf_price_max ?? "—")} · Macro {String(recWh.watermarks?.macro_max ?? "—")} · VIX {String(recWh.watermarks?.vix_max ?? "—")}</strong></div>
                    <div><span>PG Russell DM / Growth / Value Max</span><strong>{String(recWh.watermarks?.dm_russell_max ?? "—")} / {String(recWh.watermarks?.dm_growth_max ?? "—")} / {String(recWh.watermarks?.dm_value_max ?? "—")}</strong></div>
                    <div><span>Upstream ETF Dates (IWO / IWM / SPY)</span><strong>{String(recFresh.benchmark?.upstream_api_max_dates?.IWO ?? "—")} · {String(recFresh.benchmark?.upstream_api_max_dates?.IWM ?? "—")} · {String(recFresh.benchmark?.upstream_api_max_dates?.SPY ?? "—")}</strong></div>
                    <div><span>Benchmark Staging Fresh</span><span className={"badge " + (recFresh.benchmark?.fresh ? "positive" : "warning")}>{String(recFresh.benchmark?.fresh ?? false)}</span></div>
                  </div>
                  {recWh.book_coverage && (
                    <div className="table-scroll" style={{ marginTop: "12px" }}>
                      <table>
                        <thead>
                          <tr>
                            <th>Book</th>
                            <th>Active Members</th>
                            <th>Matched Valid</th>
                            <th>Bad OHLCV</th>
                            <th>Coverage</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(recWh.book_coverage as Record<string, Record<string, any>>).map(([bk, cov]) => (
                            <tr key={bk}>
                              <td><strong>{BOOK_NAMES[bk as Book] ?? bk}</strong></td>
                              <td>{num(Number(cov.active_members ?? 0))}</td>
                              <td>{num(Number(cov.matched_valid ?? 0))}</td>
                              <td>{num(Number(cov.bad_ohlcv ?? 0))}</td>
                              <td>{num(Number(cov.coverage_ratio ?? 0) * 100, 1)}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Prospective Capture Protocol &amp; Scheduler Hardening</h2>
                      <p><code>{String(recSched.task_name ?? "FlowOS_V4_Prospective_Shadow_Capture")}</code> · V3 Preserved: <code>{String(recSched.v3_scheduler_preserved ?? true)}</code></p>
                    </div>
                    <span className={"badge " + (recSched.scheduler_operational ? "positive" : "warning")}>
                      {recSched.scheduler_operational ? "SCHEDULER OPERATIONAL" : "NEEDS HARDENING"}
                    </span>
                  </div>
                  <div className="health-list">
                    <div><span>Official Captured Sessions</span><strong>{Number(recProsp.official_captured_sessions ?? 0)}</strong></div>
                    <div><span>Mature Untouched Sessions</span><strong>{Number(recProsp.mature_untouched_sessions ?? 0)} / {Number(recProsp.min_mature_sessions_required ?? 120)}</strong></div>
                    <div><span>Pending Outcome Maturity</span><strong>{Number(recProsp.pending_outcome_maturity_sessions ?? 0)}</strong></div>
                    <div><span>Missed Official Sessions</span><strong>{Array.isArray(recProsp.missed_sessions) && recProsp.missed_sessions.length ? recProsp.missed_sessions.join(", ") : "None"}</strong></div>
                    <div><span>Frozen Russell SHA Verified</span><span className={"badge " + (recProsp.frozen_model_integrity?.verified ? "positive" : "danger")}>{String(recProsp.frozen_model_integrity?.verified ?? false)}</span></div>
                    <div><span>Ledger Chain Integrity</span><span className={"badge " + (recProsp.ledger_integrity?.valid ? "positive" : "danger")}>{String(recProsp.ledger_integrity?.valid ?? false)}</span></div>
                    <div><span>Repetition / Exit Meaning</span><strong>{String(recSched.repetition_interval ?? "NONE")} · {String(recSched.task_info?.last_result_meaning ?? "—")}</strong></div>
                  </div>
                  {Array.isArray(recFresh.reasons) && recFresh.reasons.length > 0 && (
                    <div style={{ padding: "12px 16px 0", fontSize: "12px" }}>
                      <strong>Freshness Determination Reasons:</strong>
                      <ul style={{ margin: "6px 0 0", paddingLeft: "18px", lineHeight: 1.6 }}>
                        {(recFresh.reasons as string[]).map((rs) => (
                          <li key={rs}>{rs}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              </div>

              {(Array.isArray(recRca.primary_root_causes) && recRca.primary_root_causes.length > 0) && (
                <section className="panel" style={{ marginTop: "16px" }}>
                  <div className="panel-heading">
                    <div>
                      <h2>Confirmed Root Causes &amp; Active Pipeline Alerts</h2>
                      <p>Milestones verified from genuine local telemetry · Outcomes remain sealed (<code>outcomes_exposed=false</code>)</p>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", padding: "0 18px 14px" }}>
                    {Object.entries((rec.milestones || {}) as Record<string, boolean>).map(([ms, ok]) => (
                      <span key={ms} className={"badge " + (ok ? "positive" : "warning")}>{ms}: {String(ok)}</span>
                    ))}
                  </div>
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Severity</th>
                          <th>Category</th>
                          <th>Confirmed Summary</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(recRca.primary_root_causes as Record<string, any>[]).map((rc) => (
                          <tr key={String(rc.id)}>
                            <td><strong>{String(rc.id)}</strong></td>
                            <td><span className={"badge " + (rc.severity === "CRITICAL" ? "danger" : "warning")}>{String(rc.severity)}</span></td>
                            <td><code>{String(rc.category)}</code></td>
                            <td>{String(rc.summary)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {Array.isArray(recInc.recent_alerts) && recInc.recent_alerts.length > 0 && (
                    <div className="table-scroll" style={{ marginTop: "14px" }}>
                      <table>
                        <thead>
                          <tr>
                            <th>Alert Code</th>
                            <th>Severity</th>
                            <th>Remediation Guidance &amp; Message</th>
                            <th>Timestamp (UTC)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(recInc.recent_alerts as Record<string, any>[]).slice(0, 10).map((al, idx) => (
                            <tr key={`${al.fingerprint ?? al.category ?? idx}-${idx}`}>
                              <td><code>{String(al.category ?? "ALERT")}</code></td>
                              <td><span className={"badge " + (al.severity === "CRITICAL" || al.severity === "HIGH" ? "danger" : "warning")}>{String(al.severity)}</span></td>
                              <td>{String(al.message ?? "")}</td>
                              <td>{String(al.at_utc ?? "").slice(0, 19)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </>
          ) : (
            <div className="empty">
              <RefreshCw size={22} />
              <h3>Pipeline Recovery Telemetry Unavailable</h3>
              <p>Ensure the V4 backend API is connected with ops scope credentials.</p>
            </div>
          )}
        </>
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

      {tab === "deployment" && (
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Deployment Readiness &amp; Release Engineering</h2>
              <p>
                Version: <code>{String(depRes.data?.release_version ?? "—")}</code> · Signing:{" "}
                <code>{String(depRes.data?.signing_status ?? "—")}</code> · Channel:{" "}
                <code>{String(depRes.data?.release_channel ?? "—")}</code>
              </p>
            </div>
            <span className="badge warning">
              <LockKeyhole size={12} /> {String(depRes.data?.governance?.policy ?? "SHADOW_ONLY")} ·{" "}
              {String(depRes.data?.readiness_verdict ?? "LOADING")}
            </span>
          </div>
          {depRes.loading && !depRes.data ? (
            <V4LoadingBlock label="Loading release manifest & deployment readiness gates…" />
          ) : depRes.error ? (
            <V4ErrorNotice title="Deployment Readiness Unavailable" error={depRes.error} errorCode={depRes.errorCode} />
          ) : (
            <>
              <div className="stats-grid" style={{ padding: "14px 18px" }}>
                <div className="stat">
                  <div className="stat-top"><span>Readiness Verdict</span></div>
                  <div className="stat-value policy-text">{String(depRes.data?.readiness_verdict ?? "—")}</div>
                  <div className="stat-sub">Config v{String(depRes.data?.config_schema_version ?? "—")} · Matrix {String(depRes.data?.compatibility_matrix_version ?? "—")}</div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>API Compatibility</span></div>
                  <div className="stat-value policy-text">
                    {(depRes.data?.compatibility_matrix as Record<string, unknown> | undefined)?.compatible ? "COMPATIBLE" : "CHECK"}
                  </div>
                  <div className="stat-sub">
                    Backend ops: {String(((depRes.data?.compatibility_matrix as Record<string, Record<string, unknown>> | undefined)?.backend)?.ops_endpoints_exposed ?? "—")} · Frontend ops: {String(((depRes.data?.compatibility_matrix as Record<string, Record<string, unknown>> | undefined)?.frontend)?.supported_v4_ops_count ?? "—")}
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Dependency Scans</span></div>
                  <div className="stat-value policy-text">{String(depRes.data?.dependency_security?.npm_audit_status ?? "—")}</div>
                  <div className="stat-sub">
                    Python advisory: {String(depRes.data?.dependency_security?.python_advisory_scan_status ?? "INCOMPLETE")}
                  </div>
                </div>
                <div className="stat">
                  <div className="stat-top"><span>Prospective Continuity</span></div>
                  <div className="stat-value">
                    {Number(depRes.data?.prospective_summary?.mature_untouched_sessions ?? 0)} / {Number(depRes.data?.prospective_summary?.min_mature_sessions_required ?? 120)}
                  </div>
                  <div className="stat-sub">
                    Official: {String(depRes.data?.prospective_summary?.official_captured_sessions ?? "—")} · Frozen Match: {String(depRes.data?.prospective_summary?.frozen_model_sha_match ?? "—")}
                  </div>
                </div>
              </div>
              <div className="health-list" style={{ padding: "0 18px 14px" }}>
                <div><span>Config Profiles Valid</span><code>{String(depRes.data?.configuration_readiness?.all_profiles_valid ?? "—")}</code></div>
                <div><span>Sanitized Env Templates Clean</span><code>{String(depRes.data?.configuration_readiness?.all_env_templates_clean ?? "—")}</code></div>
                <div><span>Container Specs / Daemon / Runtime Verified</span><code>{`${String(depRes.data?.container_readiness?.specs_all_passed ?? false)} / ${String(depRes.data?.container_readiness?.docker_daemon_reachable ?? false)} / ${String(depRes.data?.container_readiness?.container_runtime_execution_verified ?? false)}`}</code></div>
                <div><span>Isolated Backup Rehearsal Passed</span><code>{String(depRes.data?.backup_status ?? false)}</code></div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Gate</th>
                      <th>Status</th>
                      <th>Blocking</th>
                      <th>Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(depRes.data?.gates ?? []).map((g) => (
                      <tr key={g.gate}>
                        <td><strong>{g.gate}</strong></td>
                        <td><span className={`badge ${g.status === "PASS" ? "positive" : "warning"}`}>{g.status}</span></td>
                        <td>{String(g.blocking)}</td>
                        <td>{g.detail}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}
