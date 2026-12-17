# Evidence index

- [Requirements](requirements.json) and [guide traceability](../docs/REQUIREMENTS_TRACEABILITY.md) map requirements to implementation and test identifiers.
- [Results](test_results.json) separates local and hosted runs. Null timestamps identify cases blocked before execution. P30 is worker health. P31 is the public guide. P26 checks safe handling of an actual unavailable database in production and a damaged PDF locally.
- [Deployment](deployment_status.json) records deployed source revisions and provider build results. These are distinct from later evidence-only commits.
- [Metrics](model_metrics.json) includes candidate selection, final class metrics and validation decisions. [Dataset counts](dataset_summary.json) describe the V3 splits. [Confusion matrices](confusion_matrices/) use actual rows by predicted columns.
- [API examples](api_examples.json) pair synthetic input with actual responses. Keys match [worker test IDs](worker_results.json). The [OpenAPI document](openapi.json) describes private worker methods. Supply the bearer token only in a trusted server process.
- [Production screenshots](screenshots/production/) and [development screenshots](screenshots/local/) are separate. The [sample paper](sample.pdf) is original synthetic material. No photographs of participants were used.

Reproduction requires the private approved inputs and verified models. See the [setup commands](../README.md), [walkthrough](evaluator_walkthrough.md), [known limitations](known_limitations.md) and [test instructions](../docs/operations.md). The checks use synthetic test records, never human participant counts.

[Browser checks](browser_checks.json) cover two additional public homepage navigations. They are recorded separately from the 30 web cases. The login probes in deployment_status.json used the intended evaluator identities. Both requests failed before any account could be confirmed. The corresponding signed-in cases remain blocked in the journey.
