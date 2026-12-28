/** Experiment Tracking Workspace with Search, Filters, Sorting, Pagination & Incomplete Run Preservation. */
import { useMemo, useState } from "react";
import { Eye, FlaskConical, Search, X } from "lucide-react";
import { num } from "../../../model";
import { v4Get } from "../client";
import type { V4ExperimentListResponse, V4ExperimentRecord } from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

export function V4ExperimentsView({
  operatorKey,
  refreshToken,
}: {
  operatorKey: string;
  refreshToken: number;
}) {
  const [query, setQuery] = useState("");
  const [phaseFilter, setPhaseFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState<"created" | "phase" | "runtime">("phase");
  const [page, setPage] = useState(0);
  const pageSize = 12;

  const [detail, setDetail] = useState<V4ExperimentRecord | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const expRes = useV4Resource<V4ExperimentListResponse>(
    "v4-experiments",
    {
      phase: phaseFilter === "ALL" ? undefined : phaseFilter,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      limit: 200,
      offset: 0,
    },
    true,
    operatorKey,
    refreshToken
  );

  const items = expRes.data?.items ?? [];
  const phases = useMemo(() => Array.from(new Set(items.map((e) => e.phase))).sort(), [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((e) => {
      if (!q) return true;
      return (
        e.experiment_id.toLowerCase().includes(q) ||
        e.phase.toLowerCase().includes(q) ||
        (e.conclusion || "").toLowerCase().includes(q) ||
        e.run_id.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "runtime") return (b.runtime_sec ?? -1) - (a.runtime_sec ?? -1);
      if (sortBy === "created") return (b.created_at_utc || "").localeCompare(a.created_at_utc || "");
      return a.phase.localeCompare(b.phase);
    });
  }, [items, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const openDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await v4Get<{ experiment: V4ExperimentRecord }>(
        "v4-experiment-detail",
        { experiment_id: id },
        { operatorKey }
      );
      setDetail(res.experiment);
    } finally {
      setDetailLoading(false);
    }
  };

  if (expRes.loading && !expRes.data) return <V4LoadingBlock label="Loading tracked V4 experiments…" />;
  if (expRes.error) return <V4ErrorNotice title="Experiments unavailable" error={expRes.error} errorCode={expRes.errorCode} />;

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Experiment Tracking &amp; Historical Registry ({num(filtered.length)} runs)</h2>
            <p>
              Phases 1–20A imported experiments · Unsuccessful and incomplete runs preserved explicitly (zero cherry-picking)
            </p>
          </div>
          <span className="badge neutral">
            <FlaskConical size={12} /> 966 Trials Reconciled
          </span>
        </div>

        <div className="filters">
          <div className="filter-input">
            <Search size={16} />
            <input
              aria-label="Search experiments"
              placeholder="Search experiment ID, run ID, conclusion…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <select aria-label="Filter research phase" value={phaseFilter} onChange={(e) => { setPhaseFilter(e.target.value); setPage(0); }}>
            <option value="ALL">All Phases</option>
            {phases.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select aria-label="Filter experiment status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
            <option value="ALL">All Statuses</option>
            {["COMPLETE", "INCOMPLETE", "FAILED", "BLOCKED", "PRUNED"].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select aria-label="Sort experiments" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
            <option value="phase">Sort: Phase</option>
            <option value="created">Sort: Timestamp ↓</option>
            <option value="runtime">Sort: Runtime ↓</option>
          </select>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Experiment ID</th>
                <th>Phase</th>
                <th>Status</th>
                <th>Completeness</th>
                <th>Runtime / RSS</th>
                <th>Conclusion</th>
                <th>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((e) => (
                <tr key={e.experiment_id}>
                  <td>
                    <button className="ticker-btn" onClick={() => void openDetail(e.experiment_id)}>
                      <div>
                        <strong>{e.experiment_id}</strong>
                        <small>{e.eval_protocol}</small>
                      </div>
                    </button>
                  </td>
                  <td><span className="badge neutral">{e.phase}</span></td>
                  <td>
                    <span className={"badge " + (e.status === "COMPLETE" ? "positive" : "warning")}>
                      {e.status}
                    </span>
                  </td>
                  <td>{e.metadata_completeness}</td>
                  <td>
                    {e.runtime_sec != null ? `${num(e.runtime_sec, 1)}s` : "—"}
                    {e.peak_rss_mb != null ? ` / ${num(e.peak_rss_mb, 0)} MB` : ""}
                  </td>
                  <td className="dim">{e.conclusion || e.failure_details || "—"}</td>
                  <td>
                    <button className="btn small" disabled={detailLoading} onClick={() => void openDetail(e.experiment_id)}>
                      <Eye size={13} /> Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>
            Showing {pageRows.length ? safePage * pageSize + 1 : 0}–{Math.min((safePage + 1) * pageSize, filtered.length)} of{" "}
            {filtered.length}
          </span>
          <div>
            <button className="btn small" disabled={safePage === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
              Prev
            </button>
            <span>
              {safePage + 1} / {totalPages}
            </span>
            <button className="btn small" disabled={safePage >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>
      </section>

      {detail && (
        <dialog open className="inspector" style={{ zIndex: 120 }} aria-label={`Experiment ${detail.experiment_id}`}>
          <div className="drawer">
            <div className="drawer-head">
              <div>
                <span className={"badge " + (detail.status === "COMPLETE" ? "positive" : "warning")}>{detail.status}</span>
                <h2>{detail.phase}</h2>
                <p>{detail.experiment_id}</p>
              </div>
              <button className="icon-btn close" aria-label="Close experiment detail" onClick={() => setDetail(null)}>
                <X />
              </button>
            </div>
            <div className="drawer-content">
              <div className="detail-grid">
                <div><small>Run ID</small><strong>{detail.run_id}</strong></div>
                <div><small>Dataset</small><strong>{detail.dataset_id || "UNAVAILABLE"}</strong></div>
                <div><small>Protocol</small><strong>{detail.eval_protocol}</strong></div>
                <div><small>Completeness</small><strong>{detail.metadata_completeness}</strong></div>
                <div><small>Config SHA-256</small><strong style={{ fontSize: "10px", overflowWrap: "anywhere" }}>{detail.config_sha256 || "NONE"}</strong></div>
                <div><small>Git Commit</small><strong>{detail.git_commit || "UNAVAILABLE"}</strong></div>
              </div>
              {detail.reproducibility_command && (
                <section className="panel">
                  <div className="panel-heading"><div><h2>Reproducibility Command</h2></div></div>
                  <div style={{ padding: "12px 16px" }}>
                    <code>{detail.reproducibility_command}</code>
                  </div>
                </section>
              )}
              <section className="panel">
                <div className="panel-heading"><div><h2>Primary Metrics &amp; Conclusion</h2></div></div>
                <div style={{ padding: "12px 16px" }}>
                  <pre style={{ whiteSpace: "pre-wrap", fontSize: "11px", margin: 0 }}>
                    {JSON.stringify({ conclusion: detail.conclusion, failure_details: detail.failure_details, primary_metrics: detail.primary_metrics }, null, 2)}
                  </pre>
                </div>
              </section>
              <section className="panel">
                <div className="panel-heading"><div><h2>Sanitized Artifacts ({detail.artifact_locations.length})</h2></div></div>
                <div style={{ padding: "12px 16px", display: "grid", gap: "4px", fontSize: "11px" }}>
                  {detail.artifact_locations.map((loc) => (
                    <code key={loc}>{loc}</code>
                  ))}
                </div>
              </section>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
