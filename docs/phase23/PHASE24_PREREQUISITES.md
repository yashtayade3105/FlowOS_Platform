# Phase 24 Prerequisites & Open Governance Boundaries

Before starting any future live operations or Phase 24 work:

1. **Point-in-Time External Data Acquisition (`ACQ-01` through `ACQ-04`):** Historical universe membership, delisting returns, corporate actions, and verified vendor publication timestamps remain uncertified (`pit_certified=false`).
2. **Prospective Validation Threshold:** Frozen Russell shadow collection requires at least `120` mature forward trading sessions (`currently 0 / 120`, ledger anchored `2026-12-28`, `outcomes_exposed=false`).
3. **Production Deployment Lock:** Governance locks (`policy=SHADOW_ONLY`, `production_eligible=false`, `selected_production_model=null`, `live_weight=0.0`, `auto_promote=false`) remain enforced across both Phase 22 API and Phase 23 Next.js BFF contracts.
4. **Phase 22 Backend Dependencies:** Local serving tested strictly over loopback `http://127.0.0.1:8044` with scoped `Bearer` tokens. Public deployment requires full external hardening outside the scope of Phase 23.
5. **Non-Persisted Walk-Forward Configurations:** Nine Phase 17/19 walk-forward entries remain configuration-only metadata (`HTTP 503 ARTIFACT_UNAVAILABLE_NOT_PERSISTED` on `/research/predict`).
