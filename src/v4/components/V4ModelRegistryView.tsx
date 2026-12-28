/** Searchable Model Registry, Model Card Drawer, Lineage Inspector & Compatibility-Checked Comparison. */
import { useMemo, useState } from "react";
import { BookOpen, Eye, GitCompareArrows, Layers3, LockKeyhole, Search, ShieldCheck, X } from "lucide-react";
import { BOOK_NAMES, BOOKS, num, readable, type Book } from "../../../model";
import { v4Get } from "../client";
import type {
  V4ModelCardItem,
  V4ModelCardsResponse,
  V4ModelCompareResponse,
  V4ModelListResponse,
  V4ModelRecord,
  V4ResearchMetricsResponse,
} from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";
import { V4VisualizationPanel } from "./V4VisualizationPanel";

export function V4ModelRegistryView({
  operatorKey,
  refreshToken,
  selectedBook,
  onSelectBook,
  onLaunchInfer,
}: {
  operatorKey: string;
  refreshToken: number;
  selectedBook: Book;
  onSelectBook: (b: Book) => void;
  onLaunchInfer: (modelId: string, version: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [bookFilter, setBookFilter] = useState<string>("ALL");
  const [familyFilter, setFamilyFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [horizonFilter, setHorizonFilter] = useState<string>("ALL");
  const [page, setPage] = useState(0);
  const pageSize = 12;

  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);
  const [compareResult, setCompareResult] = useState<V4ModelCompareResponse | null>(null);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareLoading, setCompareLoading] = useState(false);

  const [inspectedModel, setInspectedModel] = useState<V4ModelRecord | null>(null);
  const [inspectedCard, setInspectedCard] = useState<V4ModelCardItem | null>(null);
  const [cardLoading, setCardLoading] = useState(false);

  const modelsRes = useV4Resource<V4ModelListResponse>(
    "v4-models",
    {
      book: bookFilter === "ALL" ? undefined : bookFilter,
      family: familyFilter === "ALL" ? undefined : familyFilter,
      status: statusFilter === "ALL" ? undefined : statusFilter,
      query: query.trim() || undefined,
      limit: 200,
      offset: 0,
    },
    true,
    operatorKey,
    refreshToken
  );

  const metricsRes = useV4Resource<V4ResearchMetricsResponse>(
    "v4-research-metrics",
    {},
    true,
    operatorKey,
    refreshToken
  );

  const allItems = useMemo(() => {
    const base = modelsRes.data?.items ?? [];
    if (horizonFilter === "ALL") return base;
    return base.filter((m) => String(m.horizon_sessions) === horizonFilter);
  }, [modelsRes.data, horizonFilter]);

  const distinctFamilies = useMemo(() => {
    return Array.from(new Set((modelsRes.data?.items ?? []).map((m) => m.model_family))).sort();
  }, [modelsRes.data]);

  const totalPages = Math.max(1, Math.ceil(allItems.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const pageItems = allItems.slice(safePage * pageSize, (safePage + 1) * pageSize);

  const toggleCompare = (key: string) => {
    setCompareError(null);
    setCompareResult(null);
    setSelectedForCompare((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : prev.length < 4 ? [...prev, key] : prev
    );
  };

  const runCompare = async () => {
    if (selectedForCompare.length < 2) return;
    setCompareLoading(true);
    setCompareError(null);
    setCompareResult(null);
    try {
      const res = await v4Get<V4ModelCompareResponse>(
        "v4-models-compare",
        { specs: selectedForCompare.join(",") },
        { operatorKey, bypassCache: true, retries: 0 }
      );
      setCompareResult(res);
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : "Comparison rejected by backend.");
    } finally {
      setCompareLoading(false);
    }
  };

  const openInspector = async (m: V4ModelRecord) => {
    setInspectedModel(m);
    setInspectedCard(null);
    setCardLoading(true);
    try {
      const res = await v4Get<V4ModelCardsResponse>(
        "v4-model-cards",
        { model_id: m.model_id, version: m.version, limit: 1 },
        { operatorKey }
      );
      setInspectedCard(res.items[0] ?? null);
    } catch {
      setInspectedCard(null);
    } finally {
      setCardLoading(false);
    }
  };

  if (modelsRes.loading && !modelsRes.data) return <V4LoadingBlock label="Loading Phase 21 Model Registry…" />;
  if (modelsRes.error) return <V4ErrorNotice title="Model Registry Unavailable" error={modelsRes.error} errorCode={modelsRes.errorCode} />;

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Enterprise Model Registry ({num(allItems.length)} matching versions)</h2>
            <p>
              Immutable artifacts &amp; research configurations from SQLite registry · Promotion disabled (<code>production_eligible=false</code>)
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            {selectedForCompare.length > 0 && (
              <>
                <button className="btn small primary" disabled={selectedForCompare.length < 2 || compareLoading} onClick={() => void runCompare()}>
                  <GitCompareArrows size={14} /> Compare ({selectedForCompare.length})
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    setSelectedForCompare([]);
                    setCompareResult(null);
                    setCompareError(null);
                  }}
                >
                  Clear
                </button>
              </>
            )}
          </div>
        </div>

        <div className="filters">
          <div className="filter-input">
            <Search size={16} />
            <input
              aria-label="Search registered models"
              placeholder="Search model ID, version or target…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
            />
          </div>
          <select aria-label="Filter book" value={bookFilter} onChange={(e) => { setBookFilter(e.target.value); setPage(0); }}>
            <option value="ALL">All Books</option>
            {BOOKS.map((b) => (
              <option key={b} value={b}>
                {BOOK_NAMES[b]}
              </option>
            ))}
          </select>
          <select aria-label="Filter model family" value={familyFilter} onChange={(e) => { setFamilyFilter(e.target.value); setPage(0); }}>
            <option value="ALL">All Families</option>
            {distinctFamilies.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
          <select aria-label="Filter lifecycle status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
            <option value="ALL">All Lifecycles</option>
            {["SHADOW_ONLY", "RESEARCH_ONLY", "VALIDATION_PENDING", "ARCHIVED", "QUARANTINED", "REJECTED"].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select aria-label="Filter horizon" value={horizonFilter} onChange={(e) => { setHorizonFilter(e.target.value); setPage(0); }}>
            <option value="ALL">All Horizons</option>
            <option value="20">20d</option>
            <option value="5">5d</option>
            <option value="60">60d</option>
          </select>
        </div>

        {compareError && <V4ErrorNotice title="Incompatible Comparison Blocked" error={compareError} errorCode="HTTP_422" />}

        {compareResult && (
          <div style={{ padding: "0 18px 16px" }}>
            <div className="notice">
              <ShieldCheck size={18} />
              <div>
                <strong>
                  Compatible Side-by-Side Comparison · Target: {compareResult.shared_target} · Horizon: {compareResult.shared_horizon_sessions}d
                </strong>
                <p>Champion auto-selection disabled (<code>champion_auto_selected=false</code>).</p>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Model ID</th>
                    <th>Version</th>
                    <th>Book</th>
                    <th>Lifecycle</th>
                    <th>Persisted</th>
                    <th>Mean AUC</th>
                    <th>Mean Brier</th>
                    <th>Mean Rank IC</th>
                  </tr>
                </thead>
                <tbody>
                  {compareResult.models.map((cm) => (
                    <tr key={`${cm.model_id}@${cm.version}`}>
                      <td><strong>{cm.model_id}</strong></td>
                      <td>{cm.version}</td>
                      <td>{BOOK_NAMES[cm.book as Book] ?? cm.book}</td>
                      <td><span className="badge neutral">{cm.lifecycle_status}</span></td>
                      <td>{cm.has_persisted_artifact ? "Yes" : "No"}</td>
                      <td>{typeof cm.eval_metrics?.mean_year_auc === "number" ? num(cm.eval_metrics.mean_year_auc, 4) : "—"}</td>
                      <td>{typeof cm.eval_metrics?.mean_year_brier === "number" ? num(cm.eval_metrics.mean_year_brier, 4) : "—"}</td>
                      <td>{typeof cm.eval_metrics?.mean_year_rank_ic === "number" ? num(cm.eval_metrics.mean_year_rank_ic, 4) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Cmp</th>
                <th>Model ID / Version</th>
                <th>Book</th>
                <th>Target &amp; Horizon</th>
                <th>Lifecycle</th>
                <th>Artifact Integrity</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((m) => {
                const key = `${m.model_id}@${m.version}`;
                const checked = selectedForCompare.includes(key);
                return (
                  <tr key={key}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select ${key} for comparison`}
                        checked={checked}
                        disabled={!checked && selectedForCompare.length >= 4}
                        onChange={() => toggleCompare(key)}
                      />
                    </td>
                    <td>
                      <button className="ticker-btn" onClick={() => void openInspector(m)}>
                        <div>
                          <strong>
                            {m.model_id} {m.immutable_protected && <LockKeyhole size={12} style={{ verticalAlign: "middle" }} />}
                          </strong>
                          <small>
                            {m.version} · Schema: {m.feature_schema_id}
                          </small>
                        </div>
                      </button>
                    </td>
                    <td>{BOOK_NAMES[m.book as Book] ?? m.book}</td>
                    <td>
                      <div>{m.target_definition}</div>
                      <small className="dim">{m.horizon_sessions} sessions</small>
                    </td>
                    <td>
                      <span
                        className={
                          "badge " +
                          (m.lifecycle_status === "SHADOW_ONLY"
                            ? "positive"
                            : m.lifecycle_status === "QUARANTINED"
                            ? "danger"
                            : "neutral")
                        }
                      >
                        {m.lifecycle_status}
                      </span>
                    </td>
                    <td>
                      {m.has_persisted_artifact ? (
                        <span className={"badge " + (m.verification_status === "VERIFIED_AGAINST_TRUSTED_MANIFEST" ? "positive" : "warning")}>
                          {readable(m.verification_status)}
                        </span>
                      ) : (
                        <span className="badge warning">Not persisted (config only)</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button className="btn small" onClick={() => void openInspector(m)}>
                          <Eye size={13} /> Inspect
                        </button>
                        <button
                          className="btn small primary"
                          onClick={() => onLaunchInfer(m.model_id, m.version)}
                          title={m.has_persisted_artifact ? "Run research inference" : "Test unavailable 503 enforcement"}
                        >
                          <Layers3 size={13} /> Infer
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>
            Showing {pageItems.length ? safePage * pageSize + 1 : 0}–{Math.min((safePage + 1) * pageSize, allItems.length)} of{" "}
            {allItems.length}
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

      <V4VisualizationPanel metricsData={metricsRes.data} selectedBook={selectedBook} onSelectBook={onSelectBook} />

      {inspectedModel && (
        <dialog open className="inspector" style={{ zIndex: 120 }} aria-label={`Inspect ${inspectedModel.model_id}`}>
          <div className="drawer">
            <div className="drawer-head">
              <div>
                <span className="badge neutral">{inspectedModel.lifecycle_status}</span>
                <h2>{inspectedModel.model_id.split("/").slice(-1)[0]}</h2>
                <p>
                  {inspectedModel.model_id} @ {inspectedModel.version}
                </p>
              </div>
              <button className="icon-btn close" aria-label="Close model detail" onClick={() => setInspectedModel(null)}>
                <X />
              </button>
            </div>
            <div className="drawer-content">
              <div className="detail-grid">
                <div><small>Target Definition</small><strong>{inspectedModel.target_definition}</strong></div>
                <div><small>Horizon</small><strong>{inspectedModel.horizon_sessions} sessions</strong></div>
                <div><small>Dataset ID</small><strong>{inspectedModel.dataset_id}</strong></div>
                <div><small>Feature Schema</small><strong>{inspectedModel.feature_schema_id}</strong></div>
                <div><small>Persisted Binary</small><strong>{inspectedModel.has_persisted_artifact ? "Verified Disk Joblib" : "None (Config Only)"}</strong></div>
                <div><small>Production Eligible</small><strong>false (SHADOW_ONLY)</strong></div>
              </div>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2>Cryptographic Fingerprints &amp; Lineage</h2>
                  </div>
                </div>
                <div className="health-list">
                  <div><span>Verification</span><span className="badge neutral">{inspectedModel.verification_status}</span></div>
                  <div><span>Artifact SHA-256</span><code className="hash-value">{inspectedModel.artifact_sha256 || "NONE"}</code></div>
                  <div><span>Config SHA-256</span><code className="hash-value">{inspectedModel.config_sha256 || "NONE"}</code></div>
                  <div><span>Training Data FP</span><code className="hash-value">{inspectedModel.training_data_sha256 || "NONE"}</code></div>
                </div>
              </section>
              <section className="panel">
                <div className="panel-heading">
                  <div>
                    <h2><BookOpen size={15} style={{ verticalAlign: "middle", marginRight: 5 }} />Model Card</h2>
                  </div>
                </div>
                <div style={{ padding: "14px 16px" }}>
                  {cardLoading ? (
                    <V4LoadingBlock label="Fetching model card…" />
                  ) : inspectedCard ? (
                    <pre style={{ whiteSpace: "pre-wrap", fontSize: "11px", lineHeight: 1.5, margin: 0 }}>
                      {inspectedCard.card_markdown}
                    </pre>
                  ) : (
                    <p className="small-note">Model card unavailable for this version.</p>
                  )}
                </div>
              </section>
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
