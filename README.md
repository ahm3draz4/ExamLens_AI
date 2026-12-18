# ExamLens AI

**Current access** The Owner and one new private student account have access following the 18 December reset. Registration is paused and all previous evaluator credentials are invalid. Earlier test evidence predates this reset.


[Live application](https://examlens-ai.vercel.app) · [Source repository](https://github.com/ahm3draz4/ExamLens_AI) · [Evidence index](evaluation/README.md) · [Guide compliance](docs/REQUIREMENTS_TRACEABILITY.md) · [Walkthrough](evaluation/evaluator_walkthrough.md)

**AI-Powered Past-Paper Analysis and Adaptive Viva Preparation System**

ExamLens helps computer science students turn permitted past papers into a revision plan. A student can find recurring concepts across differently worded questions, check a source, give a written or spoken answer and revisit the feedback.

**Production verified on 18 December 2026 PKT.** All 30 live web checks and 17 hosted inference checks passed. Separate evaluator sessions confirmed role separation, Cloudinary document retrieval and MongoDB history. See [live results](evaluation/production_journey.json), [account checks](evaluation/evaluator_checks.json) and [limitations](evaluation/known_limitations.md). The updated paper and video document the recovery.

![Production home page](evaluation/screenshots/production/home.png)

[IEEE-format report](docs/submission/rendered/ExamLens_IEEE_Report.pdf) · [Presentation](docs/submission/rendered/ExamLens_Presentation.pdf) · [Narrated demo](docs/submission/rendered/ExamLens_Narrated_Demo.mp4) · [Disclosure](docs/ai_declaration.md)

The 4:46 demo combines live StudyLens and CMS footage with a labeled local workflow. It uses synthetic English narration and synthetic records.

## StudyLens and administration

Upload permitted PDFs in StudyLens. Teach Me retrieves passages across the subject. Prepare Me makes source-linked questions, Test Me opens practice exams and Improve Me revisits earlier errors. Read the citations before relying on a response. Suggested marks indicate answer depth. They are separate from the practice item count. Coverage depends on text extraction and explicit evidence. The classifier was trained on computer science topics.

The [Owner Control Center](https://examlens-ai.vercel.app/owner) requires a privately verified account UUID in the server setting `OWNER_ACCOUNT_ID`. Never assign a shared evaluator account. See [operations and handover](ANTIGRAVITY_HANDOVER.md). StudyLens uses local retrieval unless a learner consents. On production, Groq GPT-OSS 120B handles tutoring and advisory grading. Qwen 3.8 27B handles topic patterns and exam preparation. See [live checks](evaluation/coaching_checks.json) and [synthetic benchmark](evaluation/free_benchmark.json). OpenRouter is configured for zero-price fallback with z-ai/glm-5.3:free. See [Owner portal checks](evaluation/portal_checks.json).

Authenticated routes include GET /api/stats, GET /api/study and POST /api/teach (material ID, query, level, action and consent). GET /api/owner and POST /api/owner are Owner-only. Configuration saves require the current revision and confirmation. See [StudyLens checks](evaluation/study_checks.json) and [upgrade evidence](evaluation/professional_checks.json). Run `cd webapp && node --test tests/professor.test.mjs` for isolated provider contracts.

## The study workflow

Students often have multiple documents and limited time to turn them into practice. A repeated question can be a useful revision signal even when its wording changes. ExamLens keeps the evidence behind each suggestion.

1. Add a subject and optional syllabus topics. Upload the original [five-item worksheet](evaluation/sample.pdf) or paste numbered questions. Edit mistakes against the original page.
2. Inspect predicted topics and related questions. Review the available signals behind each priority. A high frequency cannot predict the next exam.
3. Attach a checked answer or use the cited question bank. Choose a written response or viva. Optional English speech recognition produces an editable draft. Typed responses always work in the study flow.
4. Compare the response with the reference and review the proposed class. Rate feedback, select another eligible question or finish a session. History records attempts and supports search.
5. Administrators maintain additional shared topics, questions, citations and references. They can inspect aggregate activity, rating totals and service versions. Personal records and documents remain owner-scoped.

**Access.** Dedicated evaluator credentials belong in the private official university submission form. Both roles were verified. The student workspace contains a five-question demo and two attempts. No passwords are published here. The repository is private by owner request. Arrange instructor access before submission.

| Live topic analysis | Live answer review |
|---|---|
| ![Frequency analysis](evaluation/screenshots/production/analysis.png) | ![Written practice](evaluation/screenshots/production/written.png) |

[Dashboard](evaluation/screenshots/production/dashboard.png) · [Mobile history](evaluation/screenshots/production/history-mobile.png) · [Transcript](evaluation/screenshots/production/speech.png) · [Administration](evaluation/screenshots/production/admin.png)

## System design

~~~mermaid
flowchart LR
  B[React student and admin views] --> N[Next.js Node API]
  N --> M[(MongoDB Atlas)]
  N --> C[Cloudinary authenticated raw PDFs]
  N --> F[Private FastAPI grader]
  F --> P[PDFium and topic classifier]
  F --> S[MiniLM embedding similarity]
  F --> G[Answer model and review rules]
  F --> W[Private Whisper worker]
  G --> N
  N --> B
~~~

The Node.js server owns authentication, authorization, rate limits, data access and Zod validation. The worker validates Pydantic schemas and loads trusted model artifacts. It runs without a browser token or persistent notebook. Three Vercel Hobby deployments separate the website, grader and speech runtime. Splitting speech resolved a function package size failure. [Operations](docs/operations.md) describes packaging and setup.

MongoDB stores one versioned user workspace. Subjects contain paper associations. Each question points to a paper and may link to similar questions. An attempt stores the question and reference at submission time, response, class, review flag, version, time, mode and optional rating. Private PDFs use opaque server-assigned IDs. Only shared additions project into another account's practice bank. An expiring usage collection supports throttling. A unique email index and revision-checked writes guard consistency. See the [schema, wireframes and endpoint table](docs/design.md).

## AI and data

The [V3 audit](datasets/audit/dataset_report.md) records 20,767 rows. The 18,988 ASAG records matched across CSV and Parquet. V3 excluded 13 potential question overlaps, 115 training records with overlapping reference material and 607 DigiKlausur rows awaiting clearance. Grading families are grouped by question. Selection uses training and validation only. This recovery preserved the existing independent evaluations.

| Source | Scope and licence | Train | Validation | Test | Extra domain test |
|---|---|---:|---:|---:|---:|
| GATE CSE | Eight topics, listing declares CC0 | 1,630 | 327 | 329 | — |
| Mendeley course queries | Separate 27-topic task, CC BY 4.0 | 2,213 | 442 | 443 | — |
| SemEval and SAF English | CC BY-SA 3.0 and CC BY 4.0 | 7,659 | 1,614 | 1,882 | 4,228 |

Read the [original sources, changes and restrictions](datasets/audit/licence_report.md) and [split counts and label distributions](evaluation/dataset_summary.json). Raw answers, original papers and private weights are omitted. Underlying exam rights remain uncertain. Do not redistribute the corpus.

- **Topics.** The selected scikit-learn pipeline combines word and character TF–IDF with multinomial naive Bayes. Logistic regression and linear SVM candidates were evaluated on validation. Below 0.60 or without letters, the API returns Unknown. Out-of-domain topics may still be assigned high confidence.
- **Similarity.** Mean-pooled all-MiniLM-L6-v2 ONNX embeddings link candidates at cosine 0.82 over at most 100 questions. Lexical or exact checks are fallbacks. Each link needs inspection.
- **Grading.** Balanced histogram gradient boosting compares question, reference and response using overlap, TF–IDF and latent semantic features. Confidence is temperature-scaled. [Review rules](inference/evaluation.py) handle selected short forms, negation and conflicting order descriptions. Explicit overrides have no numeric confidence and require manual review. Ratings are stored separately. The trained grader does not generate answers or award examination marks.
- **Speech.** Whisper Base English runs on the private voice service. The student corrects the transcript before grading. Errors in technical English are possible.
- **Adaptation.** The normalized priority uses 30% distinct-paper recurrence, 20% detected marks, 20% syllabus alignment, 15% dependency cues and 15% weakness by default. Missing signals drop out. Reviewed answers do not count as performance evidence. Session selection excludes prior items and favors less-practiced questions.

### Frozen CPU results

| Cohort | Accuracy | Macro precision | Macro recall | Macro F1 | Weighted F1 |
|---|---:|---:|---:|---:|---:|
| Broad topics | 89.36% | 89.30% | 89.38% | 89.15% | 89.14% |
| Grading on unseen questions | 46.28% | 45.92% | 46.13% | 45.97% | 46.36% |
| Grading on unseen domains | 58.25% | 55.31% | 54.87% | 54.95% | 57.91% |

The reviewed decision rule changed validation macro F1 from 50.35% to 50.47% while accuracy fell from 51.36% to 50.99%. This is exploratory. On the original full test, 140 incorrect answers received the correct class. Never grade an examination with this model. The separate [21-item case study](docs/evaluation/results.md) matched 14 labels and is part of that same test.

[Topic matrix](evaluation/confusion_matrices/topic_classifier_confusion_test.png) · [Grading matrix](evaluation/confusion_matrices/answer_grader_confusion_test.png) · [Domain matrix](evaluation/confusion_matrices/answer_grader_confusion_test_unseen_domains.png) · [Full metrics and latency](evaluation/model_metrics.json) · [Model cards](docs/model_cards.md)

The [DistilBERT notebook](ml/notebooks/04_train_answer_grader.ipynb) uses the private training and validation partitions only. [Project state](PROJECT_STATE.md) records job status and checkpoint recovery. Kaggle supplied a CPU runtime. The second epoch achieved **46.65% validation macro F1** against 50.35% for the baseline on identical rows. See the [comparison](ml/results/answer_grader/transformer_comparison.json) and [validation confusion matrix](evaluation/confusion_matrices/distilbert_validation.png). An independent reload reproduced eight saved logits within 0.000002. A separate [multi-reference MiniLM candidate](ml/results/answer_grader/semantic_validation.json) achieved 50.33% on the same validation cohort. The stronger CPU baseline remains deployed.

## Local installation

Use Node 24, npm 11, Python 3.12, FFmpeg and optionally English Tesseract. Mount trusted CPU exports at ml/models/topic_classifier and ml/models/answer_grader, each with model.joblib and model.sha256. Independently check those digests against the tracked metrics before loading joblib. Private weights require authorized access or regeneration using approved data.

~~~sh
python -m venv .venv
.venv/bin/python -m pip install -r inference/requirements.txt
python scripts/dev_settings.py
export PRETRAINED_DIR="$PWD/.local-models"
.venv/bin/python -m inference.download
.venv/bin/python -m inference.local
~~~

In a second terminal run the web application.

~~~sh
cd webapp
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3160
~~~

The helper creates an ignored local settings file with fresh secrets and selects local SQLite and files. Production disables the development adapter. The [web settings template](webapp/.env.example) and [inference template](inference/production/.env.example) contain names only. Production requires MONGODB_URI, AUTH_SECRET, INFERENCE_URL, INFERENCE_TOKEN and the three CLOUDINARY settings. ADMIN_ACCOUNT_ID is a verified account identifier supplied only on the server. Each worker has its own token. The grader uses VOICE_URL and VOICE_TOKEN to reach speech. The [environment record](ENVIRONMENT_STATUS.md) documents vault mappings. Never commit an environment file with values.

### Reproduction and tests

Use the private inputs in the layout in the [audit](datasets/audit/dataset_report.md). The data checks need PyArrow. Run training commands only for a fresh reproduction after model choices are frozen. They include a final evaluation. Do not tune on test data or overwrite the verified models in a recovery checkout.

~~~sh
python scripts/check_prepared.py /workspace/ExamLens_AI_inputs/extracted
python scripts/prepare_v3.py /workspace/ExamLens_AI_inputs
DATA=/workspace/ExamLens_AI_inputs/ExamLens_Prepared_v3
python ml/scripts/train_topic_classifier.py --splits "$DATA/splits"
python ml/scripts/train_answer_grader.py --splits "$DATA/splits"
python ml/scripts/validation_review.py "$DATA"
~~~

With both services running, install ReportLab, Python Playwright and system Chromium for acceptance tests. Supply authorized test credentials through a private process environment as described in [operations](docs/operations.md).

~~~sh
python -m unittest inference.test_api ml.tests.test_cpu_models
python webapp/tests/journey.py
cd webapp
TEST_ORIGIN=http://127.0.0.1:3160 TEST_INFERENCE=1 npm test
npm run check
npx eslint app components lib
~~~

Stop the development server before running npm run build in the same directory. The deployed worker suite runs with python scripts/verify_worker.py and an operator-supplied INFERENCE_TOKEN. No credentials belong in browser code.

### API and verification

A signed-in client sends a JSON body such as the following to POST /api/grade. The server looks up the bank reference.

~~~json
{"questionId":"bank-3","mode":"viva","answer":"LIFO"}
~~~

The response includes the question and a saved attempt with label, review flag, feedback, timestamp and model version. See [actual inference responses](evaluation/api_examples.json), [worker OpenAPI](evaluation/openapi.json), [test results](evaluation/test_results.json) and [traceability](docs/REQUIREMENTS_TRACEABILITY.md). Local checks passed for 12 Python tests, three Node API suites, 30 browser and API cases, lint and a production build. Check the [known limits](evaluation/known_limitations.md) before relying on the site.

## Security and ownership

The server uses bcrypt cost 12, HTTP-only session cookies, expiry and revocation, origin checks, owner-scoped lookups, validated payloads and a 50-operation daily AI allowance. Uploaded PDFs are untrusted inputs. No document instruction is executed. Student records and ratings remain separate from training data. See [privacy](webapp/app/privacy/page.tsx).

Ahmed Raza is the sole student. He supplied the project direction, source package and cloud configuration. ChatGPT and Codex contributed substantially to implementation, ML workflows, testing, debugging and writing. The demo uses synthetic speech. See the [AI-tool disclosure](docs/ai_declaration.md), [research protocol](docs/research.md), [proposal](docs/proposal.pdf) and [project guide mapping](docs/PROJECT_REQUIREMENTS.md). No interviews, student observations or instructor approvals have been invented.

Future priorities include a five-student usability study, richer subject rubrics, evaluation with multiple expert references and technical speech error measurement. Credits include the cited data authors, scikit-learn, Hugging Face, DistilBERT, MiniLM, Whisper, PDFium, Next.js, FastAPI, Lucide, DM Sans, Fraunces and IEEEtran.

## Account security, feedback and exports

Select **Study files** to save semester notes, organize documents, bookmark questions and export an A4 study guide, mock exam, answer key or practice history. Use **Feedback** on public and student pages. Report a specific question or assessment from the study bank or feedback panel. The Owner can review corrections and respond through notifications.

Provider-dependent sign-in and email features require verified server settings. Existing password login remains available. See [activation steps and security limits](docs/operations.md). Run the isolated recovery and review checks from webapp with `node --test tests/identity.test.mjs`.
