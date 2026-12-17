# Requirements traceability

Web API paths are relative to /api. Model paths refer to the private worker. Blocked production cases have separate local outcomes in evaluation/local_journey.json. See PROJECT_REQUIREMENTS.md for guide pages.

## Evidence summary

| Guide requirement | Implementation and result | Evidence |
|---|---|---|
| Trained models | Topic macro F1 89.15% on 329 held-out questions. CPU grader 45.97% on 1,882 unseen-question answers and 54.95% on 4,228 unseen-domain answers. | [Metrics](../evaluation/model_metrics.json) · [Model cards](model_cards.md) |
| Validation-only selection | On the same 1,614 answers, CPU 50.35%, review policy 50.47%, MiniLM enrichment 50.33%, Kaggle DistilBERT 46.65%. Retain CPU with review. | [Comparison](../ml/results/answer_grader/transformer_comparison.json) · [Checkpoint reload](../ml/results/distilbert/reload.json) |
| Integrated AI | Hosted extraction, classification, semantic matching, grading and Whisper. 17 of 17 worker checks passed. | [API specification](../evaluation/openapi.json) · [Responses](../evaluation/api_examples.json) · [Worker tests](../evaluation/worker_results.json) |
| Reproducible testing | Run `python scripts/check_evidence.py` offline, then `python scripts/verify_worker.py` with the operator token. Use the case IDs below to locate results. | [Setup and test commands](../README.md#reproduction-and-tests) · [Operations](operations.md) · [Guide pages](PROJECT_REQUIREMENTS.md) |

## Application cases

|Requirement|Status|Source|Page|Endpoint|Case|Observed|Evidence|Limitation|
|---|---|---|---|---|---|---|---|---|
|Problem and discovery|partial|docs/research.md|/|—|P01|Rendered desktop homepage|evaluation/test_results.json|Proposed audience. Interviews and approval pending|
|Public introduction and help|pass|webapp/app/page.tsx|/how-it-works|—|P31|All steps available|evaluation/test_results.json|—|
|Secure registration|fail|webapp/lib/auth.ts|/register|POST auth/register|P02|503|evaluation/test_results.json|Rate limit by email|
|Session management|blocked|webapp/lib/auth.ts|/login|POST auth/logout|P29|Blocked by Atlas login at registration|evaluation/test_results.json|Single active session|
|Student authentication|blocked|webapp/lib/auth.ts|/login|POST auth/login|P03|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Invalid credentials|blocked|webapp/lib/auth.ts|/login|POST auth/login|P05|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Role enforcement|blocked|webapp/lib/admin.ts|/admin|GET admin|P06|Blocked by Atlas login at registration|evaluation/test_results.json|One server-bound administrator|
|Admin bank and monitored usage|blocked|webapp/components/Admin.tsx|/admin|POST, PATCH, DELETE admin|P28|Blocked by Atlas login at registration|evaluation/test_results.json|Aggregate data only|
|Admin login|blocked|webapp/lib/auth.ts|/login|POST auth/login|P04|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Subject creation and reading|blocked|webapp/components/Library.tsx|/subjects|GET, POST subjects|P07|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Subject edit|blocked|webapp/app/api/[...route]/route.ts|/subjects|PATCH subjects/{id}|P08|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Subject removal|blocked|webapp/lib/papers.ts|/subjects|DELETE subjects/{id}|P09|Blocked by Atlas login at registration|evaluation/test_results.json|Cascade, no undo|
|Document upload|blocked|webapp/lib/storage.ts|/papers|POST papers|P10|Blocked by Atlas login at registration|evaluation/test_results.json|PDF up to 4 MB|
|Document extraction and retrieval|blocked|inference/documents.py|/papers|GET papers/{id}/file|P11|Blocked by Atlas login at registration|evaluation/test_results.json|Hosted OCR unavailable|
|Editable questions and practice|blocked|webapp/components/Questions.tsx|/questions|PATCH questions/{id}|P15|Blocked by Atlas login at registration|evaluation/test_results.json|Reference needs verification|
|Topic model|blocked|inference/classifier.py|/questions|POST analyze|P12|Blocked by Atlas login at registration|evaluation/test_results.json|Eight labels|
|Repeated questions|blocked|inference/similarity.py|/analysis|POST analyze|P13|Blocked by Atlas login at registration|evaluation/test_results.json|Up to 100 semantic candidates|
|Topic counts and priorities|blocked|webapp/lib/practice.ts|/analysis|GET stats|P14|Blocked by Atlas login at registration|evaluation/test_results.json|Heuristic weights|
|Written practice|blocked|webapp/components/Practice.tsx|/written|POST grade|P15|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Automated feedback|blocked|inference/grader.py|/written|POST grade|P16|Blocked by Atlas login at registration|evaluation/test_results.json|Can misgrade. Self-review only|
|Viva microphone|blocked|inference/speech.py|/viva|POST transcribe|P17|Blocked by Atlas login at registration|evaluation/test_results.json|Synthetic microphone|
|Editable transcript|blocked|webapp/components/Practice.tsx|/viva|POST grade|P18|Blocked by Atlas login at registration|evaluation/test_results.json|English|
|Adaptive follow-up|blocked|webapp/lib/practice.ts|/viva|POST viva/next|P19|Blocked by Atlas login at registration|evaluation/test_results.json|Selection from referenced questions|
|Saved assessments|blocked|webapp/lib/store.ts|/history|GET history|P20|Blocked by Atlas login at registration|evaluation/test_results.json|Workspace bounded at 2 MiB|
|Dashboard|blocked|webapp/components/Workspace.tsx|/dashboard|GET stats|P21|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Persistence|blocked|webapp/lib/store.ts|/history|GET history|P22|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Ownership|blocked|webapp/lib/papers.ts|/papers|GET papers/{id}|P23|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|File validation|blocked|webapp/lib/request.ts|/papers|POST papers|P24|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Input validation|blocked|webapp/lib/core.ts|/subjects|POST subjects|P25|Blocked by Atlas login at registration|evaluation/test_results.json|—|
|Error handling|pass|webapp/lib/ai.ts|/papers|POST papers|P26|Unavailable message on failed registration|evaluation/test_results.json|Production failure check differs from local damaged PDF|
|Responsive design|pass|webapp/app/globals.css|/|—|P27|360 px homepage fits|evaluation/test_results.json|Physical device checks pending|
|Model availability|pass|inference/main.py|/health|GET /models|P30|200|evaluation/test_results.json|See W02 for versions|
|Settings|local|webapp/components/Workspace.tsx|/settings|PATCH profile|B2|Profile preference persisted|docs/testing_report.md|Local browser only|
|Usage limits|local|webapp/lib/store.ts|/login|POST auth/login|A1|429 on excess attempts|webapp/tests/api.test.mjs|Authentication throttle tested. Daily AI cap by inspection|
|Model evaluation|evaluated|ml/scripts/train_cpu.py|/analysis|POST grade|EL-1|14/21 raw classes matched|docs/evaluation/results.md|Frozen 21-case subset|
|Five-user study|pending|docs/research.md|/|—|H1|No participants|docs/research.md|No genuine observations|
|Privacy|reviewed|webapp/app/privacy/page.tsx|/privacy|—|R1|Privacy page exists|webapp/app/privacy/page.tsx|Privacy copy and deletion controls|
|Version control|partial|PROJECT_STATE.md|—|—|R2|Private main read back|PROJECT_STATE.md|Private per owner, instructor access required|
|Academic report, video and viva|partial|docs/ai_declaration.md|—|—|R3|Materials rendered|PROJECT_STATE.md|Separate submission package and student review required|
