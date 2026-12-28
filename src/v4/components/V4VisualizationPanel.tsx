/** Genuine data-driven SVG charts for retrospective book metrics & explicit chart unavailability states. */
import { useMemo, useState } from "react";
import { BarChart3, Info } from "lucide-react";
import { BOOK_NAMES, BOOKS, num, readable, type Book } from "../../../model";
import type { V4ResearchMetricsResponse } from "../contracts";

type MetricKey = "mean_year_auc" | "mean_year_brier" | "mean_year_rank_ic";

export function V4VisualizationPanel({
  metricsData,
  selectedBook,
  onSelectBook,
}: {
  metricsData: V4ResearchMetricsResponse | null;
  selectedBook: Book;
  onSelectBook: (b: Book) => void;
}) {
  const [metric, setMetric] = useState<MetricKey>("mean_year_brier");

  const rows = useMemo(() => {
    const list = metricsData?.books?.[selectedBook] ?? [];
    const extracted = list
      .map((item) => {
        const em = item.eval_metrics || {};
        const val = typeof em[metric] === "number" && Number.isFinite(em[metric]) ? (em[metric] as number) : null;
        return {
          modelId: item.model_id,
          version: item.version,
          target: item.target_definition,
          hasArtifact: item.has_persisted_artifact,
          auc: typeof em.mean_year_auc === "number" ? (em.mean_year_auc as number) : null,
          brier: typeof em.mean_year_brier === "number" ? (em.mean_year_brier as number) : null,
          rankIc: typeof em.mean_year_rank_ic === "number" ? (em.mean_year_rank_ic as number) : null,
          activeVal: val,
        };
      })
      .filter((r) => r.activeVal !== null);

    return extracted.sort((a, b) =>
      metric === "mean_year_brier"
        ? (a.activeVal ?? Infinity) - (b.activeVal ?? Infinity)
        : (b.activeVal ?? -Infinity) - (a.activeVal ?? -Infinity)
    );
  }, [metricsData, selectedBook, metric]);

  const maxAbs = useMemo(() => {
    if (!rows.length) return 1;
    if (metric === "mean_year_brier") return Math.max(0.3, ...rows.map((r) => r.activeVal ?? 0));
    if (metric === "mean_year_auc") return Math.max(0.65, ...rows.map((r) => r.activeVal ?? 0));
    return Math.max(0.08, ...rows.map((r) => Math.abs(r.activeVal ?? 0)));
  }, [rows, metric]);

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>Retrospective Research Metrics Visualization ({BOOK_NAMES[selectedBook]})</h2>
          <p>
            Genuine Phase 9 aggregate metrics fetched from <code>/api/v4/research-metrics</code> · Retrospective 2020–2023 development folds (not out-of-sample certification)
          </p>
        </div>
        <div className="filters" style={{ padding: 0 }}>
          <select aria-label="Visualization book" value={selectedBook} onChange={(e) => onSelectBook(e.target.value as Book)}>
            {BOOKS.map((b) => (
              <option key={b} value={b}>
                {BOOK_NAMES[b]}
              </option>
            ))}
          </select>
          <select aria-label="Visualization metric" value={metric} onChange={(e) => setMetric(e.target.value as MetricKey)}>
            <option value="mean_year_brier">Brier Loss (Lower better ↓)</option>
            <option value="mean_year_auc">ROC-AUC (Higher better ↑)</option>
            <option value="mean_year_rank_ic">Spearman Rank IC (Higher better ↑)</option>
          </select>
        </div>
      </div>

      {rows.length > 0 ? (
        <div className="histogram">
          <div style={{ display: "grid", gap: "10px" }}>
            {rows.map((r) => {
              const v = r.activeVal ?? 0;
              const pctWidth = Math.max(4, Math.min(100, (Math.abs(v) / maxAbs) * 100));
              const shortName = r.modelId.replace(`flowos_v4/${selectedBook}/`, "");
              return (
                <div className="compare-row" key={`${r.modelId}@${r.version}`}>
                  <span title={`${r.modelId} (${r.target})`}>
                    {readable(shortName)} <small className="dim">({r.version})</small>
                  </span>
                  <div className="meter" style={{ height: "10px" }}>
                    <span
                      style={{
                        width: `${pctWidth}%`,
                        background: shortName.includes("vendor")
                          ? "var(--amber)"
                          : shortName.includes("xgboost")
                          ? "var(--accent)"
                          : "var(--teal)",
                      }}
                    />
                  </div>
                  <strong>{num(v, 4)}</strong>
                </div>
              );
            })}
          </div>
          <div className="chart-foot" style={{ marginTop: "14px" }}>
            <span>
              <BarChart3 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
              {rows.length} verified models with numeric {metric}
            </span>
            <span>Per-epoch ROC/PR coordinate arrays &amp; hypothetical equity curves unavailable in <code>/api/v4/research-metrics</code></span>
          </div>
        </div>
      ) : (
        <div className="empty">
          <Info size={22} />
          <h3>Numeric fold metrics unavailable for selection</h3>
          <p>
            Phase 17/19 non-persisted replay entries do not expose scalar Phase 9 keys on this view. Select persisted Phase 9 models or inspect Phase 18/19 archival artifacts.
          </p>
        </div>
      )}
    </section>
  );
}
