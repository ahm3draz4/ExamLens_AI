# Requirements traceability

Web API paths are relative to /api. Model paths refer to the private worker. All 30 live web cases passed. Local results are separate. See [dedicated account checks](../evaluation/evaluator_checks.json). See PROJECT_REQUIREMENTS.md for guide pages.

## Evidence summary

| Guide requirement | Implementation and result | Evidence |
|---|---|---|
| Trained models | Topic macro F1 89.15% on 329 held-out questions. CPU grader 45.97% on 1,882 unseen-question answers and 54.95% on 4,228 unseen-domain answers. | [Metrics](../evaluation/model_metrics.json) · [Model cards](model_cards.md) |
| Validation-only selection | On the same 1,614 answers, CPU 50.35%, review policy 50.47%, MiniLM enrichment 50.33%, Kaggle DistilBERT 46.65%. Retain CPU with review. | [Comparison](../ml/results/answer_grader/transformer_comparison.json) · [Checkpoint reload](../ml/results/distilbert/reload.json) |
| Integrated AI | Hosted extraction, classification, semantic matching, grading and Whisper. 17 of 17 worker checks passed. | [API specification](../evaluation/openapi.json) · [Responses](../evaluation/api_examples.json) · [Worker tests](../evaluation/worker_results.json) |
| Reproducible testing | Run `python scripts/check_evidence.py` offline, then `python scripts/verify_worker.py` with the operator token. Use the case IDs below to locate results. | [Setup and test commands](../README.md#reproduction-and-tests) · [Operations](operations.md) · [Guide pages](PROJECT_REQUIREMENTS.md) |

## Additional acceptance evidence

| Capability | Implementation | Verification |
|---|---|---|
| Correctable topic priorities | webapp/lib/intelligence.ts, GET /api/stats | evaluation/professional_checks.json. Missing signals excluded. No predictive validity claimed. |
| Study materials, question generation and CMS | webapp/lib/study.ts, webapp/lib/manage.ts, /api/study and /api/manage | evaluation/study_checks.json on the preceding CMS deployment |
| Grounded Professor and role separation | webapp/lib/professor.ts, webapp/lib/control.ts, /api/teach and /api/owner | evaluation/professional_checks.json. Production Owner binding pending. |
| Optional provider safety | webapp/tests/professor.test.mjs | Run node --test tests/professor.test.mjs in webapp. Synthetic adapters only. |

## Application cases

|Requirement|Status|Source|Page|Endpoint|Case|Observed|Evidence|Limitation|
|---|---|---|---|---|---|---|---|---|
|Problem and discovery|partial|docs/research.md|/|—|P01|Rendered desktop homepage|evaluation/test_results.json|Proposed audience. Interviews and approval pending|
|Public introduction and help|pass|webapp/app/page.tsx|/how-it-works|—|P31|All steps available|evaluation/test_results.json|—|
|Secure registration|pass|webapp/lib/auth.ts|/register|POST auth/register|P02|201|evaluation/test_results.json|Rate limit by email|
|Session management|pass|webapp/lib/auth.ts|/login|POST auth/logout|P29|Profile returned 401|evaluation/test_results.json|Single active session|
|Student authentication|pass|webapp/lib/auth.ts|/login|POST auth/login|P03|Logged in|evaluation/test_results.json|—|
|Invalid credentials|pass|webapp/lib/auth.ts|/login|POST auth/login|P05|401|evaluation/test_results.json|—|
|Role enforcement|pass|webapp/lib/admin.ts|/admin|GET admin|P06|Four methods denied, role unchanged and page redirected|evaluation/test_results.json|One server-bound administrator|
|Admin bank and monitored usage|pass|webapp/components/Admin.tsx|/admin|POST, PATCH, DELETE admin|P28|Overview, publish, edit and remove passed|evaluation/test_results.json|Aggregate data only|
|Admin login|pass|webapp/lib/auth.ts|/login|POST auth/login|P04|Authenticated administrator|evaluation/test_results.json|—|
|Subject creation and reading|pass|webapp/components/Library.tsx|/subjects|GET, POST subjects|P07|Read after create|evaluation/test_results.json|—|
|Subject edit|pass|webapp/app/api/[...route]/route.ts|/subjects|PATCH subjects/{id}|P08|Computer science|evaluation/test_results.json|—|
|Subject removal|pass|webapp/lib/papers.ts|/subjects|DELETE subjects/{id}|P09|Removed, subsequent read returned 404|evaluation/test_results.json|Cascade, no undo|
|Document upload|pass|webapp/lib/storage.ts|/papers|POST papers|P10|201|evaluation/test_results.json|PDF up to 4 MB|
|Document extraction and retrieval|pass|inference/documents.py|/papers|GET papers/{id}/file|P11|Original bytes match|evaluation/test_results.json|Hosted OCR unavailable|
|Editable questions and practice|pass|webapp/components/Questions.tsx|/questions|PATCH questions/{id}|P15|written|evaluation/test_results.json|Reference needs verification|
|Topic model|pass|inference/classifier.py|/questions|POST analyze|P12|Operating System, Operating System, Computer Networks, Programming and Data Structure, Digital Logic|evaluation/test_results.json|Eight labels|
|Repeated questions|pass|inference/similarity.py|/analysis|POST analyze|P13|semantic|evaluation/test_results.json|Up to 100 semantic candidates|
|Topic counts and priorities|pass|webapp/lib/practice.ts|/analysis|GET stats|P14|4 categories|evaluation/test_results.json|Heuristic weights|
|Written practice|pass|webapp/components/Practice.tsx|/written|POST grade|P15|written|evaluation/test_results.json|—|
|Automated feedback|pass|inference/grader.py|/written|POST grade|P16|grading-cpu-v3-5442a3f8-6fa536+review-v1 correct|evaluation/test_results.json|Can misgrade. Self-review only|
|Viva microphone|pass|inference/speech.py|/viva|POST transcribe|P17|faster-whisper-base.en-int8-3d3d5dee26 with synthetic English audio|evaluation/test_results.json|Synthetic microphone|
|Editable transcript|pass|webapp/components/Practice.tsx|/viva|POST grade|P18|Saved edited text|evaluation/test_results.json|English|
|Adaptive follow-up|pass|webapp/lib/practice.ts|/viva|POST viva/next|P19|Previous item excluded|evaluation/test_results.json|Selection from referenced questions|
|Saved assessments|pass|webapp/lib/store.ts|/history|GET history|P20|Both modes persisted|evaluation/test_results.json|Workspace bounded at 2 MiB|
|Dashboard|pass|webapp/components/Workspace.tsx|/dashboard|GET stats|P21|Two attempts after both modes|evaluation/test_results.json|—|
|Persistence|pass|webapp/lib/store.ts|/history|GET history|P22|History reopened after sign-out|evaluation/test_results.json|—|
|Ownership|pass|webapp/lib/papers.ts|/papers|GET papers/{id}|P23|Second student denied records, PDF and deletion|evaluation/test_results.json|—|
|File validation|pass|webapp/lib/request.ts|/papers|POST papers|P24|415|evaluation/test_results.json|—|
|Input validation|pass|webapp/lib/core.ts|/subjects|POST subjects|P25|Whitespace rejected|evaluation/test_results.json|—|
|Error handling|pass|webapp/lib/papers.ts|/papers|POST papers|P26|422|evaluation/test_results.json|Damaged PDF rejected. The earlier outage screenshot is historical.|
|Responsive design|pass|webapp/app/globals.css|/|—|P27|360 px homepage fits|evaluation/test_results.json|Physical device checks pending|
|Model availability|pass|inference/main.py|/health|GET /models|P30|200|evaluation/test_results.json|See W02 for versions|
|Settings|local|webapp/components/Workspace.tsx|/settings|PATCH profile|B2|Profile preference persisted|docs/testing_report.md|Local browser only|
|Usage limits|local|webapp/lib/store.ts|/login|POST auth/login|A1|429 on excess attempts|webapp/tests/api.test.mjs|Authentication throttle tested. Daily AI cap by inspection|
|Model evaluation|evaluated|ml/scripts/train_cpu.py|/analysis|POST grade|EL-1|14/21 raw classes matched|docs/evaluation/results.md|Frozen 21-case subset|
|Five-user study|pending|docs/research.md|/|—|H1|No participants|docs/research.md|No genuine observations|
|Privacy|reviewed|webapp/app/privacy/page.tsx|/privacy|—|R1|Privacy page exists|webapp/app/privacy/page.tsx|Privacy copy and deletion controls|
|Version control|partial|PROJECT_STATE.md|—|—|R2|Private main read back|PROJECT_STATE.md|Private per owner, instructor access required|
|Academic report, video and viva|partial|docs/ai_declaration.md|—|—|R3|Materials rendered|PROJECT_STATE.md|Separate submission package and student review required|

## Final access and study checks

| Feature | Source and endpoint | Evidence |
|---|---|---|
| Visitor and student feedback | webapp/lib/reviews.ts · POST /api/reviews | Synthetic submissions and MongoDB readback in evaluation/activation_checks.json. Test records excluded. |
| Academic disputes | webapp/components/Reviews.tsx · POST /api/dispute | Live synthetic report saved. Owner review and correction verified only locally. |
| Personal study files | webapp/components/StudyFiles.tsx · POST /api/organize | Live bookmark readback, cross-account denial, A4 mock export and inbox visibility |
| Google and email | webapp/lib/identity.ts · GET /api/auth/options | Live disabled state. Simulated recovery test in webapp/tests/identity.test.mjs. Live provider delivery and Google identity unverified. |
| Staff security | webapp/lib/factor.ts · POST /api/factor | Local replay and single-use backup checks. Student enrollment denied live. |
| Assessment safeguards | webapp/lib/safeguards.ts · POST /api/grade | Local numeric, unit, formula and polarity probes. No change to the reported trained-model metrics. |
| Optional PDF tutoring and advisory grading | webapp/lib/professor.ts and providers.ts · POST /api/teach with action, level, material, query, consent and saved attemptId for Grade | evaluation/coaching_checks.json on 817d7c7. Four live cited answers, unchanged stored grade and local retrieval without consent. Reproduce via docs/operations.md. |
| Model selection and cost controls | scripts/free_benchmark.py, webapp/lib/control.ts, webapp/lib/policy.ts, webapp/components/Owner.tsx · GET and POST /api/owner | evaluation/free_benchmark.json. GPT-OSS 120B and Qwen 3.8 27B each passed four synthetic checks in one batch. No general accuracy estimate. Owner controls verified locally, student denied live. OpenRouter fallback tested only with mocks. |
