/** Data Lineage, Feature Schema Quarantine & External PIT Blockers (ACQ-01..ACQ-04) Workspace. */
import { AlertTriangle, Database, LockKeyhole } from "lucide-react";
import type { V4DataQualityResponse, V4DatasetRecord, V4FeatureSchemaRecord } from "../contracts";
import { V4ErrorNotice, V4LoadingBlock, useV4Resource } from "./V4HooksAndUi";

const EXTERNAL_PIT_ACQ = [
  { id: "ACQ-01", title: "Point-in-Time Historical Index Constituents", status: "EXTERNAL_DATA_REQUIRED", impact: "Membership survivorship across Growth / Value / Russell (EV-L04)" },
  { id: "ACQ-02", title: "Delisted Security & Corporate Action Continuity", status: "EXTERNAL_DATA_REQUIRED", impact: "Missing delisting returns & ex-dividend adjustments (EV-L02)" },
  { id: "ACQ-03", title: "Total-Return vs Split-Adjusted Harmonization", status: "PARTIALLY_RESOLVED", impact: "Phase 11A harmonized to SPLIT_ADJUSTED_PRICE_RETURN_ONLY; total economic execution returns unavailable" },
  { id: "ACQ-04", title: "Verified Vendor Publication Timestamps (DM / HMS)", status: "EXTERNAL_DATA_REQUIRED", impact: "100% pre-2024 DM/HMS rows ingested >= 2026-12-02; quarantined from trusted models (EV-L05)" },
];

export function V4DataLineageView({
  operatorKey,
  refreshToken,
}: {
  operatorKey: string;
  refreshToken: number;
}) {
  const dsRes = useV4Resource<{ datasets: V4DatasetRecord[] }>("v4-datasets", {}, true, operatorKey, refreshToken);
  const fsRes = useV4Resource<{ feature_schemas: V4FeatureSchemaRecord[] }>("v4-feature-schemas", {}, true, operatorKey, refreshToken);
  const dqRes = useV4Resource<V4DataQualityResponse>("v4-data-quality", {}, true, operatorKey, refreshToken);

  if (dsRes.loading || fsRes.loading || dqRes.loading) return <V4LoadingBlock label="Loading dataset lineage & feature schemas…" />;
  const firstErr = dsRes.error || fsRes.error || dqRes.error;
  if (firstErr) return <V4ErrorNotice title="Data lineage unavailable" error={firstErr} />;

  const datasets = dsRes.data?.datasets ?? [];
  const schemas = fsRes.data?.feature_schemas ?? [];
  const dq = dqRes.data;

  return (
    <>
      <div className="notice warning">
        <LockKeyhole size={19} />
        <div>
          <strong>PIT Certification Status: False (<code>pit_certified=false</code>)</strong>
          <p>
            Datasets listed below remain uncertified for point-in-time historical membership &amp; delisting completeness. Never classify non-PIT research panels as production-grade data.
          </p>
        </div>
      </div>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Registered Datasets &amp; Return Conventions ({datasets.length})</h2>
            <p>Phase 9 C2C proxy vs Phase 11A harmonized split-adjusted O2C vs prospective archive separation</p>
          </div>
          <span className="badge warning">PIT_CERTIFIED = FALSE</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Dataset ID</th>
                <th>Classification</th>
                <th>Date Range</th>
                <th>Return Convention &amp; Target</th>
                <th>Linked Models</th>
                <th>SHA-256 Prefix</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map((d) => (
                <tr key={d.dataset_id}>
                  <td>
                    <div><strong>{d.dataset_id}</strong></div>
                    <small className="dim">{d.source_provenance}</small>
                  </td>
                  <td><span className="badge neutral">{d.classification}</span></td>
                  <td>{d.date_start || "—"} .. {d.date_end || "Open"}</td>
                  <td>
                    <div>{d.return_convention || "—"}</div>
                    <small className="dim">{d.target_definition}</small>
                  </td>
                  <td>{d.linked_models.length} models · {d.linked_experiments.length} exps</td>
                  <td><code>{(d.dataset_sha256 || "NONE").slice(0, 16)}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Feature Schema Registry &amp; Quarantine Status ({schemas.length})</h2>
            <p>Authoritative versioned column sets &amp; barred unverified vendor DM/HMS signals</p>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Schema ID</th>
                <th>Version</th>
                <th>Active Features</th>
                <th>Excluded / Quarantined</th>
                <th>Target</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {schemas.map((s) => (
                <tr key={s.schema_id}>
                  <td><strong>{s.schema_id}</strong></td>
                  <td>{s.schema_version}</td>
                  <td>{s.feature_count} ({s.features.slice(0, 4).join(", ")}{s.features.length > 4 ? "…" : ""})</td>
                  <td><span className="badge warning">{s.excluded_features.length} excluded</span></td>
                  <td>{s.target_definition}</td>
                  <td className="dim" style={{ whiteSpace: "normal", minWidth: "240px" }}>{s.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>External PIT Data Acquisition Blockers (ACQ-01..ACQ-04)</h2>
            <p>Documented source blockers remaining from Phase 11A / Phase 20A audits</p>
          </div>
          <Database size={18} />
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Blocker ID</th>
                <th>Requirement</th>
                <th>Status</th>
                <th>Research Limitation Impact</th>
              </tr>
            </thead>
            <tbody>
              {EXTERNAL_PIT_ACQ.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.id}</strong></td>
                  <td>{b.title}</td>
                  <td><span className="badge danger">{b.status}</span></td>
                  <td style={{ whiteSpace: "normal" }}>{b.impact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {dq?.known_blockers && (
          <div style={{ padding: "12px 18px" }}>
            {dq.known_blockers.map((k) => (
              <p key={k} className="small-note"><AlertTriangle size={12} style={{ verticalAlign: "middle", marginRight: 5 }} />{k}</p>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
