# Engineering decisions

- Node owns authorization and persistence. Python loads trusted CPU models. The contract is in docs/design.md.
- The minimized GPU bundle excludes final partitions. No credentials in notebooks.
- Uncertain predictions are excluded from weakness estimates. User ratings never become labels automatically.
- SQLite and local files are development-only. Use typed practice and label lexical similarity when pretrained weights are unavailable.
- The app uses checked references or a cited question bank. A bare question is insufficient evidence for generating a marking guide.

## 17 December
- Keep GitHub private because the owner explicitly requested it. Share credentials separately from code and Drive materials.
- Bind administration to a server-configured immutable user ID. Expose usage totals and shared cited questions. Do not give an evaluator bulk access to personal records.
- Use an isolated speech service to meet Vercel packaging constraints. Keep user corrections in the grading path.
- Use offline model staging on Kaggle after package-network failure. Permit a bounded last-block training fallback where CUDA is absent.
- Keep authenticated local evidence separate from live tests. A failed Atlas login must not silently switch production to development storage.
