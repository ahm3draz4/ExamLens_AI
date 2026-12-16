# Version 3 · 16 December 2026

[Original input check and matching pairs](../../docs/DATA_CHECK.md) · [Machine-readable counts](dataset_report.json) · [Manifest](dataset_manifest.json) · [Decisions](licence_report.md)

V2 contains 21,502 rows across three tasks. V3 contains **20,767** across training, development and evaluation. The source RAR and V2 remain unchanged. The working files are in `/workspace/ExamLens_AI_inputs/ExamLens_Prepared_v3` outside this checkout.

| Task | Train | Validation | Test | Unseen domains |
|---|---:|---:|---:|---:|
| Broad topics | 1,630 | 327 | 329 | — |
| Fine topics | 2,213 | 442 | 443 | — |
| Grading | 7,659 | 1,614 | 1,882 | 4,228 |

We compared all 18,988 ASAG Parquet rows to the CSV in order across seven shared columns. All matched, with blank CSV fields for nulls and a numeric tolerance of 1e-10 relative or 1e-12 absolute. The Parquet index is metadata. SAF appears once.

Fourteen cross-split matches include a whitespace variant of the same disk question and near-identical templates with distinct numbers or notation. As a conservative evaluation precaution we withheld 13 distinct lower-priority rows (11 train, 2 validation). We left every test row in place. The shared Beetle reference links different questions about voltage. V3 holds out the corresponding 115 training rows to reduce memorization risk. This is a sensitivity precaution, not evidence of identical questions. We withheld the 607 DigiKlausur rows from use pending rights clarification. The exclusion file uses one-based data rows in each original CSV.

The screening does not certify semantic independence or gold labels. Some inputs reference unavailable diagrams and answer options. Never infer a correct reference from a bare question. Evaluate local CS and AI coverage separately before relying on formative grades. Re-run the scripts below with Python 3.12 and PyArrow in an environment with the private inputs mounted.

```sh
python scripts/check_prepared.py /workspace/ExamLens_AI_inputs/extracted
python scripts/prepare_v3.py /workspace/ExamLens_AI_inputs
```
