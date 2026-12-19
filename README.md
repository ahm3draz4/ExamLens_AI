# ExamLens AI

**[Open ExamLens AI on Vercel](https://examlens-ai.vercel.app)** · [Try the sample paper](evaluation/sample.pdf) · [Model results](#model-results) · [Local setup](#local-setup)

ExamLens AI helps computer science students find recurring concepts in past papers, practise written or spoken answers and check feedback against a reference.

![ExamLens AI homepage with Get started, Log in and practice modes](docs/interface/home.png)

## From a past paper to a practice session

Exam questions often revisit a concept with different wording. Counting keywords can miss those connections. ExamLens groups related questions, keeps a link to the source and saves attempts so students can decide what to practise next. A topic’s frequency describes the uploaded papers. It cannot predict the next exam.

| Overview | Past papers |
| --- | --- |
| [![Overview with subject and question counts and recent activity](docs/interface/dashboard.png)](docs/interface/dashboard.png) | [![Past papers with PDF upload, text input, Topics and Questions tabs](docs/interface/papers.png)](docs/interface/papers.png) |
| **StudyLens AI** | **Practice** |
| [![StudyLens library with Teach Me, Prepare Me and Improve Me](docs/interface/studylens.png)](docs/interface/studylens.png) | [![Viva practice with subject, topic and difficulty filters](docs/interface/viva.png)](docs/interface/viva.png) |

These screenshots show the **live interface** with a disposable student account. The [academic snapshot](https://github.com/ahm3draz4/ExamLens_AI/tree/97fad32) predates later interface, authentication and grading changes. Running that revision locally can produce different menus and results.

1. **Overview and Subjects** — Create a subject, then check the dashboard for saved papers, questions and recent attempts.
2. **Past papers** — Upload the [five-question worksheet](evaluation/sample.pdf) or paste numbered questions. Inspect the extracted text in **Questions** and review recurring concepts in **Topics**. For example, the worksheet asks about deadlock twice. Compare the two source questions before choosing what to revise.
3. **StudyLens AI** — Add permitted course materials. Use **Teach Me** for a source-based explanation, **Prepare Me** for questions and model answers, or **Improve Me** to revisit mistakes. Check the cited passages.
4. **Practice** — Choose **Written** or **Viva**, select a topic and use a question with a checked reference. Correct any speech transcription errors before submitting. Compare the feedback with the reference and reopen the attempt in **History**.

## Access and roles

[Sign in](https://examlens-ai.vercel.app/login) · [Create a student account](https://examlens-ai.vercel.app/register) · [View the sign-in screen](docs/interface/login.png) · [Privacy](https://examlens-ai.vercel.app/privacy)

The repository is public. The live app supports email verification, password recovery and Google Sign-In. New accounts start as students. Linking Google to an existing password account requires confirming ownership. The live Settings screen includes session controls.

| Role | Scope |
| --- | --- |
| Student | Own study materials, practice, bookmarks, revision notes, history, feedback and printable exports |
| Administrator | Shared questions, references, topic management and aggregate usage |
| Owner | Separate control center for analytics, AI models, token usage, service health, website settings, security and audit events |

**Evaluator access.** Request the seeded student login from the author through the approved private course channel. The student workspace was checked with three subjects. Staff access requires separate authorization. Passwords, OAuth secrets and Owner credentials are excluded from this public repository.

## Architecture and technology

~~~mermaid
flowchart TD
  UI["Next.js and React interface"] -->|HTTPS| API["Node.js API and business logic"]
  API --> DB["MongoDB Atlas · user workspaces"]
  API --> PDF["Cloudinary · private documents"]
  API --> ID["Google OAuth and Brevo email"]
  API -->|Authenticated inference| ML["FastAPI · PDF extraction, topics, similarity and grading"]
  ML --> Voice["Speech service · faster-whisper"]
  API -->|Optional generation with consent| LLM["Groq or eligible free OpenRouter model"]
~~~

| Layer | Implementation |
| --- | --- |
| [Web interface](webapp/components) | Next.js App Router, React, TypeScript, CSS, Lucide icons, DM Sans and Fraunces |
| [Server](webapp/lib) | Node.js route handlers, Zod validation, bcryptjs, HTTP-only session cookies and server-side authorization |
| [Persistence](webapp/lib/store.ts) | MongoDB Atlas through Mongoose, revision checks on workspace updates, Cloudinary file storage. Local development uses SQLite and local files. |
| [Account services](webapp/lib/identity.ts) | Google OAuth, Brevo transactional email and [authenticator support](webapp/lib/factor.ts) |
| [Inference](inference) | Python, FastAPI, Uvicorn, Pydantic, PDFium, Pillow, scikit-learn, ONNX Runtime, MiniLM and Whisper |
| [Training and evaluation](ml) | NumPy, SciPy, scikit-learn, joblib, Matplotlib, Hugging Face models and a Kaggle DistilBERT experiment |
| Hosting and QA | Vercel web, grading and speech services, GitHub and [GitHub Actions](.github/workflows/webapp-ci.yml), Node test runner, Python unittest, Playwright, ESLint and TypeScript |

A subject groups papers. Each question retains its source and can have a checked reference. An attempt records the submitted answer, reference, label, review flag and model version. Node checks ownership before accessing private data or calling inference. See the [schema, wireframes and route inventory](docs/design.md), [engineering decisions](docs/decisions.md), [worker OpenAPI](evaluation/openapi.json) and [API examples](evaluation/api_examples.json).

## How the AI works

1. **Extract and classify.** [PDF processing](inference/documents.py) extracts text. The [topic classifier](inference/classifier.py) combines word and character TF–IDF with multinomial Naive Bayes across eight broad categories. Low-confidence text can return **Unknown**.
2. **Find related questions.** [MiniLM](inference/similarity.py) compares sentence embeddings using cosine similarity. The app can fall back to text matching. Students can inspect the original wording and correct labels.
3. **Listen and review.** [Whisper Base English](inference/speech.py) produces an editable transcript. The [CPU grader](inference/grader.py) uses a class-balanced gradient boosting model with lexical and semantic features. [Reference checks](inference/evaluation.py) flag selected conflicts for review. The output is **incorrect**, **partial** or **correct**.
4. **Coach with sources.** [StudyLens prompts and retrieval](webapp/lib/professor.ts) assemble the task, selected passages and citation requirements. [Policy defaults](webapp/lib/policy.ts) define model choices, rubric and topic and question instructions. [Provider routing](webapp/lib/providers.ts) handles generation and fallback. [Contract tests](webapp/tests/professor.test.mjs) exercise those controls.

The configured Groq models are `openai/gpt-oss-120b` and `qwen/qwen3.8-27b`. The previously verified OpenRouter fallback was `z-ai/glm-5.3:free`. Availability changes with quotas and model listings. Only eligible zero-price routes are allowed. Without consent or when providers fail, local retrieval can still return relevant material. External generation, pretrained MiniLM and Whisper are separate from the two project-trained CPU models.

## Model results

Frozen test results from [saved evaluation metrics](evaluation/model_metrics.json). Accuracy measures the proportion of correct labels. Macro F1 gives each class equal weight.

| Task | Test rows | Accuracy | Macro F1 | Confusion matrix |
| --- | ---: | ---: | ---: | --- |
| Topic classification | 329 | 89.36% | 89.15% | [Topics](evaluation/confusion_matrices/topic_classifier_confusion_test.png) |
| Answer grading on unseen questions | 1,882 | 46.28% | 45.97% | [Questions](evaluation/confusion_matrices/answer_grader_confusion_test.png) |
| Answer grading on unseen domains | 4,228 | 58.25% | 54.95% | [Domains](evaluation/confusion_matrices/answer_grader_confusion_test_unseen_domains.png) |

**Use grading for practice only.** The original grader marked 140 incorrect answers as correct on the unseen-question test. Check the reference before relying on feedback. Later live safeguards have no new independent test score. The [21-case analysis](docs/evaluation/results.md) matched 14 labels on a subset of the same test.

On the same 1,614 **validation** examples, CPU grading reached 50.35% macro F1, [MiniLM enrichment](ml/results/answer_grader/semantic_validation.json) reached 50.33% and [fine-tuned DistilBERT](ml/results/answer_grader/transformer_comparison.json) reached 46.65%. The CPU model was retained. See the [model cards](docs/model_cards.md), [training scripts](ml/scripts) and [experiment notebook](ml/notebooks/04_train_answer_grader.ipynb).

[Free-provider benchmark](evaluation/free_benchmark.json) · [AI workflow evidence](evaluation/coaching_checks.json)

### Data and attribution

| Source | Use | Train / validation / test |
| --- | --- | --- |
| GATE CSE | Eight-topic classifier | 1,630 / 327 / 329 |
| Mendeley Computer Science Course Queries | Separate 27-topic dataset | 2,213 / 442 / 443 |
| SemEval 2013 Task 7 and SAF English | Short-answer grading | 7,659 / 1,614 / 1,882, plus 4,228 unseen-domain cases |

The [V3 audit](datasets/audit/dataset_report.md) documents grouping, overlap checks and exclusions. The [licence register](datasets/audit/licence_report.md) credits the original authors and records redistribution restrictions. Raw student answers, private papers and model weights are excluded.

## Local setup

Use Node.js 24, npm 11, Python 3.12 and FFmpeg. English Tesseract is optional for local OCR. The web interface and Python worker run in separate terminals.

**Before starting inference**, obtain trusted CPU exports from the maintainer. Put `model.joblib` and `model.sha256` in each of `ml/models/topic_classifier/` and `ml/models/answer_grader/`. Verify their digests against [the recorded metrics](evaluation/model_metrics.json). Never load an untrusted joblib file. The public download command below fetches pretrained assets only.

**Terminal 1** · Run from a new checkout in a POSIX shell.

~~~bash
git clone https://github.com/ahm3draz4/ExamLens_AI.git
cd ExamLens_AI
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r inference/requirements.txt
python scripts/dev_settings.py
export PRETRAINED_DIR="$PWD/.local-models"
python -m inference.download
python -m inference.local
~~~

Run `scripts/dev_settings.py` once. It creates a private `webapp/.env.local` with fresh local secrets and refuses to overwrite an existing file. The worker listens on port 7860.

**Terminal 2** · Start from the repository root.

~~~bash
cd webapp
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3160
~~~

Open [localhost:3160](http://127.0.0.1:3160). Local mode does not require production database credentials.

### Configuration and deployment

Use [web settings](webapp/.env.example) and [worker settings](inference/production/.env.example) as templates. Keep values in server-side secret storage.

| Purpose | Settings |
| --- | --- |
| Local development only | `EXAMLENS_LOCAL` |
| Web and database | `AUTH_SECRET`, `MONGODB_URI`, `INFERENCE_URL`, `INFERENCE_TOKEN` |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Worker and speech | `MODEL_DIR`, `PRETRAINED_DIR`, `FETCH_MODELS`, `VOICE_URL`, `VOICE_TOKEN` |
| Google and Brevo | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BREVO_API_KEY`, `EMAIL_FROM` |
| Optional tutoring | `GROQ_API_KEY`, `GROQ_FREE_CONFIRMED`, `GROQ_VERIFIED_MODEL`, `OPENROUTER_API_KEY`, `OPENROUTER_VERIFIED_MODEL` |
| Restricted roles | `ADMIN_ACCOUNT_ID`, `OWNER_ACCOUNT_ID` |

1. Deploy the protected speech and inference services with trusted artifacts. Configure the worker tokens and HTTPS endpoints using the [operations guide](docs/operations.md).
2. Use `webapp/` as the Next.js project root in Vercel. Configure Atlas, Cloudinary and server secrets. Leave local mode disabled.
3. For Google Sign-In, register `https://examlens-ai.vercel.app/api/auth/google/callback` for this deployment. A different domain requires a matching callback in the [identity module](webapp/lib/identity.ts) and Google console. Verify the Brevo sender before testing delivery.
4. Check authorization, document retrieval, a saved attempt after sign-in and logout. Monitor free quotas. Never enable paid routing to recover from a provider outage.

## Testing and evidence

From `webapp/`, run the isolated identity and provider tests after installing dependencies.

~~~bash
node --test tests/identity.test.mjs tests/professor.test.mjs
npm run check
npx eslint app components lib
~~~

With both local services running and a disposable workspace, run the API suite from `webapp/`.

~~~bash
TEST_ORIGIN=http://127.0.0.1:3160 TEST_INFERENCE=1 npm test
~~~

From the repository root with the Python environment activated and CPU artifacts mounted, run the model and worker checks.

~~~bash
python -m pip install reportlab
python -m unittest inference.test_api ml.tests.test_cpu_models
~~~

Stop the development server before running `npm run build` from `webapp/`. The [test record](docs/testing_report.md), [browser checks](evaluation/browser_checks.json), [hosted workflow evidence](evaluation/production_journey.json) and [worker tests](evaluation/worker_results.json) describe specific test runs. They do not establish continuous availability.

## Limitations and next steps

- Upload searchable PDFs. Scans may need OCR first. Diagrams, equations and uncommon technical terms can be misread.
- Check source passages and correct transcripts. Question frequency and automatic feedback are imperfect revision signals.
- Free services can throttle requests. Generated explanations may be unavailable even while stored materials and CPU models remain usable.
- Planned work includes an [observed five-student study](docs/research.md), subject-specific rubrics, multiple expert references and measurement of speech errors on technical vocabulary. No learning gains are claimed.

## Academic materials and credits

[IEEE report](docs/submission/rendered/ExamLens_IEEE_Report.pdf) · [Presentation](docs/submission/rendered/ExamLens_Presentation.pdf) · [Narrated demo](docs/submission/rendered/ExamLens_Narrated_Demo.mp4) · [Proposal](docs/proposal.pdf) · [Guide mapping](docs/PROJECT_REQUIREMENTS.md)

The 4:46 demo combines live StudyLens and administration footage with a labelled local workflow. It uses synthetic English narration and sample data. The report and recording document the earlier academic release.

**Ahmed Raza** is the sole student contributor. He supplied the project direction, source package and cloud configuration. ChatGPT and Codex assisted substantially with design, implementation, training workflows, testing, troubleshooting and documentation. See the [AI-tool disclosure](docs/ai_declaration.md).

Credits include the dataset authors listed above, the maintainers of Next.js, FastAPI and scikit-learn, Hugging Face, the MiniLM and Whisper teams, PDFium, Lucide, DM Sans, Fraunces and IEEEtran.
