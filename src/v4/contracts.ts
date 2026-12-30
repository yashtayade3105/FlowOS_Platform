/** Strictly typed Phase 22 /api/v4 OpenAPI contracts and runtime validators. */

export type GovernanceContract = {
  policy: "SHADOW_ONLY";
  production_eligible: false;
  selected_production_model: null;
  live_weight: 0;
  auto_promote: false;
  pit_certified: false;
  advisory_only?: boolean;
  not_trading_recommendation?: boolean;
  phase22_started?: boolean;
  phase23_started?: boolean;
};

export type V4Operation =
  | "v4-config"
  | "v4-health"
  | "v4-readiness"
  | "v4-version"
  | "v4-governance"
  | "v4-telemetry"
  | "v4-audit-status"
  | "v4-prospective-status"
  | "v4-models"
  | "v4-model-detail"
  | "v4-model-versions"
  | "v4-model-cards"
  | "v4-models-compare"
  | "v4-experiments"
  | "v4-experiment-detail"
  | "v4-research-metrics"
  | "v4-datasets"
  | "v4-feature-schemas"
  | "v4-data-quality"
  | "v4-ops-overview"
  | "v4-ops-drift"
  | "v4-ops-incidents"
  | "v4-ops-backups"
  | "v4-ops-retraining"
  | "v4-ops-pit-readiness"
  | "v4-ops-pipeline-recovery"
  | "v4-ops-deployment"
  | "v4-ops-acceptance"
  | "v4-predict"
  | "v4-predict-batch";

export type V4ConfigStatus = {
  v4_backend_configured: boolean;
  loopback_verified: boolean;
  operator_key_required: boolean;
  connected_allowed: boolean;
  scopes_configured: {
    read: boolean;
    infer: boolean;
    ops: boolean;
  };
};

export type V4Health = {
  status: string;
  operational_health_is_not_predictive_validation: boolean;
  api_version: string;
  schema_version: number;
  registry_healthy: boolean;
  sqlite_integrity_check: string;
  registry_counts: Record<string, number>;
  cache: {
    max_entries: number;
    current_entries: number;
    cached_versions: string[];
  };
  governance: GovernanceContract;
};

export type V4Readiness = {
  ready: boolean;
  portable_mode: boolean;
  persisted_verified_models_available: number;
  frozen_shadow_verified: boolean;
  operational_health_is_not_predictive_validation: boolean;
  governance: GovernanceContract;
};

export type V4Version = {
  api_version: string;
  schema_version: number;
  phase22_config_sha256: string;
  governance: GovernanceContract;
};

export type V4GovernanceResponse = {
  governance: GovernanceContract;
  contract: GovernanceContract;
  restrictions: string[];
};

export type V4TelemetryResponse = {
  telemetry: {
    operational_health_is_not_predictive_validation: boolean;
    requests_total: number;
    errors_total: number;
    error_rate: number;
    requests_by_route: Record<string, number>;
    status_counts: Record<string, number>;
    latency_ms: {
      samples: number;
      mean_ms: number;
      p50_ms: number;
      p95_ms: number;
      p99_ms: number;
      max_ms: number;
    };
    counters: Record<string, number>;
    process_rss_mb: number;
  };
  cache: {
    max_entries: number;
    current_entries: number;
    cached_versions: string[];
  };
  governance: GovernanceContract;
};

export type V4AuditStatus = {
  phase20a_verdict_available: boolean;
  status: string;
  gates_passed?: number;
  gates_total?: number;
  operational_health_is_not_predictive_validation?: boolean;
  governance: GovernanceContract;
};

export type V4ProspectiveStatus = {
  status: string;
  frozen_model_id: string;
  frozen_model_sha256: string;
  frozen_model_verified: boolean;
  anchor_date: string;
  horizon_sessions: number;
  collected_entries: number;
  mature_sessions: number;
  min_mature_sessions_required: number;
  ledger_integrity_valid: boolean | null;
  outcomes_exposed: false;
  portable_mode?: boolean;
  official_captured_sessions?: number;
  pending_outcome_maturity_sessions?: number;
  missed_sessions?: string[];
  missed_sessions_count?: number;
  next_eligible_capture?: {
    target_session?: string;
    entry_session?: string;
    capture_deadline_utc?: string;
    earliest_post_publish_utc?: string;
  } | null;
  governance: GovernanceContract;
};

export type V4ModelRecord = {
  model_id: string;
  version: string;
  model_family: string;
  book: string;
  horizon_sessions: number;
  target_definition: string;
  feature_schema_id: string;
  dataset_id: string;
  training_data_sha256: string | null;
  training_window: string;
  calibration_window: string | null;
  config_sha256: string | null;
  artifact_path: string | null;
  artifact_sha256: string | null;
  has_persisted_artifact: boolean;
  verification_status: string;
  lifecycle_status: string;
  governance_eligible: boolean;
  production_eligible: false;
  immutable_protected: boolean;
  auto_promote: false;
  policy: "SHADOW_ONLY";
  git_commit: string | null;
  dependency_versions: Record<string, string>;
  random_seed: number | null;
  eval_metrics: Record<string, unknown>;
  limitations: string[];
  created_at_utc: string;
};

export type V4ModelListResponse = {
  items: V4ModelRecord[];
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  governance: GovernanceContract;
};

export type V4ModelCardItem = {
  model_id: string;
  version: string;
  lifecycle_status: string;
  verification_status: string;
  card_markdown: string;
};

export type V4ModelCardsResponse = {
  items: V4ModelCardItem[];
  total: number;
  limit: number;
  offset: number;
  governance: GovernanceContract;
};

export type V4ModelCompareResponse = {
  compatibility_verified: boolean;
  shared_target: string;
  shared_horizon_sessions: number;
  shared_dataset_id: string;
  champion_auto_selected: false;
  selected_production_model: null;
  governance: GovernanceContract;
  models: Array<{
    model_id: string;
    version: string;
    book: string;
    model_family: string;
    lifecycle_status: string;
    verification_status: string;
    has_persisted_artifact: boolean;
    training_window: string;
    feature_schema_id: string;
    eval_metrics: Record<string, unknown>;
    limitations: string[];
    production_eligible: false;
  }>;
};

export type V4ExperimentRecord = {
  experiment_id: string;
  phase: string;
  run_id: string;
  description: string;
  dataset_id: string | null;
  feature_schema_id: string | null;
  model_config: Record<string, unknown>;
  trial_params: Record<string, unknown>;
  eval_protocol: string;
  split_definition: Record<string, unknown>;
  primary_metrics: Record<string, unknown>;
  secondary_metrics: Record<string, unknown>;
  uncertainty: Record<string, unknown>;
  runtime_sec: number | null;
  peak_rss_mb: number | null;
  status: string;
  failure_details: string | null;
  artifact_locations: string[];
  config_sha256: string | null;
  git_commit: string | null;
  dependency_versions: Record<string, string>;
  random_seed: number | null;
  reproducibility_command: string | null;
  verification_status: string;
  conclusion: string | null;
  created_at_utc: string;
  metadata_completeness: string;
};

export type V4ExperimentListResponse = {
  items: V4ExperimentRecord[];
  total: number;
  limit: number;
  offset: number;
  governance: GovernanceContract;
};

export type V4ResearchMetricsResponse = {
  books: Record<
    string,
    Array<{
      model_id: string;
      version: string;
      target_definition: string;
      lifecycle_status: string;
      has_persisted_artifact: boolean;
      eval_metrics: Record<string, unknown>;
    }>
  >;
  note: string;
  governance: GovernanceContract;
};

export type V4DatasetRecord = {
  dataset_id: string;
  dataset_version: string;
  dataset_sha256: string | null;
  classification: string;
  source_provenance: string;
  date_start: string | null;
  date_end: string | null;
  universe: string | null;
  target_definition: string | null;
  return_convention: string | null;
  pit_certified: false;
  limitations: string[];
  linked_models: string[];
  linked_experiments: string[];
};

export type V4FeatureSchemaRecord = {
  schema_id: string;
  schema_version: string;
  schema_sha256: string;
  compatibility_tag: string;
  feature_count: number;
  features: string[];
  excluded_features: string[];
  target_definition: string;
  pit_certified: false;
  notes: string;
};

export type V4DataQualityResponse = {
  pit_certified: false;
  dataset_count: number;
  dataset_classifications: Record<string, string>;
  known_blockers: string[];
  governance: GovernanceContract;
};

export type V4SinglePredictRequest = {
  model_id: string;
  version: string;
  ticker: string;
  session_date: string;
  features: Record<string, number>;
  observation_timestamp?: string;
  as_of_timestamp?: string;
};

export type V4BatchPredictRequest = {
  model_id: string;
  version: string;
  session_date: string;
  items: Array<{ ticker: string; features: Record<string, number> }>;
  observation_timestamp?: string;
  as_of_timestamp?: string;
};

export type V4PredictionItem = {
  ticker: string;
  raw_score: number;
  research_probability: number;
  prediction_label_only: string;
};

export type V4SinglePredictResponse = {
  request_id: string;
  model_id: string;
  model_version: string;
  model_family: string;
  book: string;
  feature_schema_id: string;
  feature_schema_order: string[];
  target_definition: string;
  horizon_sessions: number;
  session_date: string;
  prediction_timestamp: string;
  artifact_sha256: string;
  config_sha256: string | null;
  training_data_sha256: string | null;
  verification_status: string;
  cache_hit: boolean;
  input_data_quality: Record<string, unknown>;
  uncertainty_metrics: Record<string, unknown>;
  research_eligibility: string;
  known_limitations: string[];
  prediction: V4PredictionItem;
  governance: GovernanceContract;
};

export type V4BatchPredictResponse = Omit<V4SinglePredictResponse, "prediction"> & {
  batch_size: number;
  latency_ms: number;
  predictions: V4PredictionItem[];
};

export type V4OpsOverviewResponse = {
  status: string;
  generated_at_utc?: string;
  health: Record<string, unknown>;
  pipeline: Record<string, unknown>;
  prospective: Record<string, unknown>;
  artifacts: Record<string, unknown>;
  backup_and_recovery: Record<string, unknown>;
  incidents_summary: { active_incidents: number; total_incidents: number; by_status: Record<string, number> };
  retraining_governance: Record<string, unknown>;
  operational_health_is_not_predictive_validation: boolean;
  governance: GovernanceContract;
};

export type V4OpsDriftResponse = {
  checked_at_utc?: string;
  status: string;
  reference_sha256: string | null;
  thresholds?: Record<string, unknown>;
  books: Record<string, unknown>;
  outcome_inspection_performed: boolean;
  governance: GovernanceContract;
};

export type V4OpsIncidentsResponse = {
  total_incidents: number;
  active_incidents: number;
  by_status: Record<string, number>;
  active_by_severity: Record<string, number>;
  items: Record<string, unknown>[];
  alerts_recent: Record<string, unknown>[];
  external_transmission: boolean;
  governance: GovernanceContract;
};

export type V4OpsBackupsResponse = {
  backup_available: boolean;
  backup_count?: number;
  retention_limit?: number;
  latest_backup_id?: string;
  latest_rehearsal?: Record<string, unknown>;
  backups: Record<string, unknown>[];
  status: string;
  governance: GovernanceContract;
};

export type V4OpsRetrainingResponse = {
  evaluated_at_utc?: string;
  allowed_outputs?: string[];
  auto_retrain_enabled: boolean;
  frozen_shadow_model_protected: boolean;
  frozen_model_id: string;
  prerequisites_status?: Record<string, unknown>;
  books: Record<string, unknown>;
  governance: GovernanceContract;
};

export type V4OpsPitReadinessResponse = {
  checked_at_utc?: string;
  pit_certified: false;
  freshness_status?: string;
  equity_etf_date_aligned?: boolean | null;
  warehouse_coverage?: Record<string, unknown>;
  acq_contracts: Record<string, unknown>[];
  phase25_pit_roadmap: string[];
  governance: GovernanceContract;
};

export type V4OpsPipelineRecoveryResponse = {
  snapshot_at_utc?: string;
  expected_phase26_commit?: string;
  infrastructure_reachable: boolean;
  data_freshness_status: string;
  capture_ready: boolean;
  predictive_pit_certified?: false;
  operational_health_is_not_predictive_validation: boolean;
  outcomes_exposed: false;
  milestones?: Record<string, boolean>;
  warehouse?: Record<string, unknown>;
  source_health?: Record<string, unknown>;
  freshness: Record<string, unknown>;
  scheduler?: Record<string, unknown>;
  prospective?: Record<string, unknown>;
  root_cause?: Record<string, unknown>;
  recovery?: Record<string, unknown>;
  incidents?: Record<string, unknown>;
  governance: GovernanceContract;
};

export type V4OpsDeploymentResponse = {
  generated_at_utc?: string;
  source?: string;
  release_version: string;
  release_channel: string;
  signing_status: string;
  config_schema_version?: number;
  compatibility_matrix_version?: string;
  compatibility_matrix?: Record<string, unknown>;
  readiness_verdict: string;
  gates: Array<{ gate: string; status: string; blocking: boolean; detail: string }>;
  dependency_security?: Record<string, unknown>;
  container_readiness?: Record<string, unknown>;
  configuration_readiness?: Record<string, unknown>;
  prospective_summary?: Record<string, unknown>;
  backup_status?: boolean;
  operational_health_is_not_predictive_validation: boolean;
  outcomes_exposed: false;
  production_eligible: false;
  governance: GovernanceContract;
};

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const isFiniteNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isProb = (v: unknown): v is number => isFiniteNum(v) && v >= 0 && v <= 1;

export function assertGovernanceLocked(v: unknown): boolean {
  if (!isObj(v)) return false;
  return (
    v.policy === "SHADOW_ONLY" &&
    v.production_eligible === false &&
    v.selected_production_model === null &&
    v.live_weight === 0 &&
    v.auto_promote === false &&
    v.pit_certified === false
  );
}

export function validateV4Response(op: V4Operation, payload: unknown): boolean {
  if (!isObj(payload)) return false;
  if (op === "v4-config") {
    return (
      typeof payload.v4_backend_configured === "boolean" &&
      typeof payload.loopback_verified === "boolean" &&
      typeof payload.connected_allowed === "boolean" &&
      isObj(payload.scopes_configured)
    );
  }
  if (!assertGovernanceLocked(payload.governance)) return false;

  switch (op) {
    case "v4-health":
      return (
        typeof payload.status === "string" &&
        payload.operational_health_is_not_predictive_validation === true &&
        typeof payload.registry_healthy === "boolean"
      );
    case "v4-readiness":
      return (
        typeof payload.ready === "boolean" &&
        payload.operational_health_is_not_predictive_validation === true
      );
    case "v4-version":
      return typeof payload.api_version === "string" && typeof payload.phase22_config_sha256 === "string";
    case "v4-governance":
      return Array.isArray(payload.restrictions) && assertGovernanceLocked(payload.contract);
    case "v4-telemetry":
      return (
        isObj(payload.telemetry) &&
        payload.telemetry.operational_health_is_not_predictive_validation === true &&
        isFiniteNum(payload.telemetry.requests_total)
      );
    case "v4-audit-status":
      return typeof payload.phase20a_verdict_available === "boolean" && typeof payload.status === "string";
    case "v4-prospective-status":
      return (
        typeof payload.status === "string" &&
        isFiniteNum(payload.mature_sessions) &&
        isFiniteNum(payload.min_mature_sessions_required) &&
        payload.outcomes_exposed === false
      );
    case "v4-models":
    case "v4-model-versions":
    case "v4-model-cards":
    case "v4-experiments":
      return Array.isArray(payload.items) && isFiniteNum(payload.total);
    case "v4-model-detail":
      return typeof payload.model_id === "string" && Array.isArray(payload.versions);
    case "v4-models-compare":
      return (
        payload.compatibility_verified === true &&
        payload.champion_auto_selected === false &&
        payload.selected_production_model === null &&
        Array.isArray(payload.models)
      );
    case "v4-experiment-detail":
      return isObj(payload.experiment) && typeof payload.experiment.experiment_id === "string";
    case "v4-research-metrics":
      return isObj(payload.books) && typeof payload.note === "string";
    case "v4-datasets":
      return Array.isArray(payload.datasets) && payload.pit_certified === false;
    case "v4-feature-schemas":
      return Array.isArray(payload.feature_schemas) && payload.pit_certified === false;
    case "v4-data-quality":
      return payload.pit_certified === false && Array.isArray(payload.known_blockers);
    case "v4-ops-overview":
      return (
        typeof payload.status === "string" &&
        payload.operational_health_is_not_predictive_validation === true &&
        isObj(payload.health)
      );
    case "v4-ops-drift":
      return (
        typeof payload.status === "string" &&
        payload.outcome_inspection_performed === false &&
        isObj(payload.books)
      );
    case "v4-ops-incidents":
      return (
        isFiniteNum(payload.active_incidents) &&
        Array.isArray(payload.items) &&
        payload.external_transmission === false
      );
    case "v4-ops-backups":
      return typeof payload.backup_available === "boolean" && typeof payload.status === "string";
    case "v4-ops-retraining":
      return (
        payload.auto_retrain_enabled === false &&
        payload.frozen_shadow_model_protected === true &&
        isObj(payload.books)
      );
    case "v4-ops-pit-readiness":
      return payload.pit_certified === false && Array.isArray(payload.acq_contracts);
    case "v4-ops-pipeline-recovery":
      return (
        typeof payload.data_freshness_status === "string" &&
        payload.operational_health_is_not_predictive_validation === true &&
        payload.outcomes_exposed === false &&
        isObj(payload.freshness)
      );
    case "v4-ops-deployment":
      return (
        typeof payload.release_version === "string" &&
        typeof payload.readiness_verdict === "string" &&
        payload.signing_status === "UNSIGNED_CHECKSUM_VERIFIED_ONLY" &&
        payload.operational_health_is_not_predictive_validation === true &&
        payload.outcomes_exposed === false &&
        payload.production_eligible === false &&
        Array.isArray(payload.gates)
      );
    case "v4-ops-acceptance":
      return (
        typeof payload.release_version === "string" &&
        typeof payload.overall_verdict === "string" &&
        payload.operational_health_is_not_predictive_validation === true &&
        payload.outcomes_exposed === false &&
        payload.production_eligible === false &&
        Array.isArray(payload.gates)
      );
    case "v4-predict":
      return (
        typeof payload.request_id === "string" &&
        isObj(payload.prediction) &&
        isProb(payload.prediction.research_probability) &&
        isFiniteNum(payload.prediction.raw_score)
      );
    case "v4-predict-batch":
      return (
        typeof payload.request_id === "string" &&
        Array.isArray(payload.predictions) &&
        payload.predictions.every(
          (p: unknown) => isObj(p) && isProb(p.research_probability) && isFiniteNum(p.raw_score)
        )
      );
  }
}
