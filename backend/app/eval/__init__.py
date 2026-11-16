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

__all__ = [
    "EvalCaseCategory",
    "EvalCaseSpec",
    "EvalConfigMetrics",
    "EvalRunRecord",
    "EvalSummary",
    "EvaluationRunnerV2",
    "build_interleaved_schedule",
    "compute_manifest_hashes",
]
