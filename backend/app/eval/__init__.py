"""Evaluation runner and benchmark manifest utilities for SE214 Sprint 3–4 (SCRUM-26 / SCRUM-30)."""

from app.eval.runner_v2 import (
    EvalCaseCategory,
    EvalCaseSpec,
    EvalConfigMetrics,
    EvalRunRecord,
    EvalSummary,
    EvaluationRunnerV2,
    build_interleaved_schedule,
    compute_manifest_hashes,
)
from app.eval.timeline_oracle_v1 import (
    TIMELINE_ORACLES_V1,
    TimelineCaseOracle,
    TimelineOracleCheckResult,
    get_timeline_oracle,
    verify_timeline_oracle_response,
)

__all__ = [
    "TIMELINE_ORACLES_V1",
    "EvalCaseCategory",
    "EvalCaseSpec",
    "EvalConfigMetrics",
    "EvalRunRecord",
    "EvalSummary",
    "EvaluationRunnerV2",
    "TimelineCaseOracle",
    "TimelineOracleCheckResult",
    "build_interleaved_schedule",
    "compute_manifest_hashes",
    "get_timeline_oracle",
    "verify_timeline_oracle_response",
]
