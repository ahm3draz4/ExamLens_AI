# ExamLens AI · 16 December 2026

## Recovery checkpoint
- The remote main branch matched local commit 246ca90 after 64e62b8. The saved V3 report records 18,988 Parquet rows compared, 20,767 V3 rows and 735 exclusions. Originals remain outside Git.
- Recovered both CPU pipelines under ml/models. Each SHA-256 matched its sidecar and the digest in ml/results/*/metrics.json. Validation macro F1 was 92.32% for topics and 50.35% for grading. Previously recorded independent results were 89.15% and 45.97%. Confusion matrices and selection tables are saved. No retraining or new test-set evaluation at recovery.
- Kaggle account search found no matching dataset or notebook. Free GPU time available at check was 30 hours. Private staging and HF transfer being checked. Resume with the most recent checkpoint below, never blindly resubmit.
