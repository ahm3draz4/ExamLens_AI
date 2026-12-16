# ExamLens AI

[Production deployment](https://examlens-ai.vercel.app) · [GitHub](https://github.com/ahm3draz4/ExamLens_AI) · [Verification](docs/testing_report.md)

ExamLens turns computer science past papers into practice questions. It tags topics, links recurring questions and lets students compare written or transcribed answers with a reference. A review warning marks uncertain assessments.

**Deployment status** Vercel built the site and Python worker. Live acceptance remains blocked. Use the tested local workflow until [the outstanding checks](BLOCKERS.md) pass.

![ExamLens landing page](docs/screens/home.png)

[Dashboard](docs/screens/dashboard.png) · [Topic analysis](docs/screens/analysis.png) · [Mobile history](docs/screens/history-mobile.png)

## Architecture and evaluation

[Design and API table](docs/design.md) · [Model cards](docs/model_cards.md) · [Audit](datasets/audit/dataset_report.md) · [Project requirements](docs/PROJECT_REQUIREMENTS.md)

React calls authenticated Next.js route handlers. They validate inputs, enforce limits and ownership, call a private FastAPI worker, validate its responses and save versioned results. MongoDB Atlas stores accounts and activity. Cloudinary stores authenticated PDFs. The website accepts pasted text as well. The analysis code uses a curated bank and student-supplied references. There is no generative prompt or invented answer key.

The CPU topic pipeline scored 89.15% macro F1 on its existing holdout. The grader scored 45.97% and is suitable only as an aid to self-review. The rule for prioritizing topics combines frequency, unflagged errors and syllabus relevance, with missing inputs omitted. Confidence is not a mark.

## Local development

Use Node 24, npm 11, Python 3.12, FFmpeg and Tesseract English. Run the commands from the repository root. On Windows use the Python executable in .venv/Scripts and the same npm scripts. Mount trusted model folders at ml/models/topic_classifier and ml/models/answer_grader or point MODEL_DIR at the private model root. See [recovery and training](docs/operations.md). Raw data and credentials are excluded from Git.

```sh
python -m venv .venv
.venv/bin/python -m pip install -r inference/requirements.txt
python scripts/dev_settings.py
.venv/bin/python -m inference.local
```

In a second terminal, run the following.

```sh
cd webapp
npm ci
npm run dev -- --hostname 127.0.0.1 --port 3157
```

The development helper generates secrets in an ignored file and enables local SQLite and file storage. It refuses to overwrite existing settings. Production disables this adapter. Use webapp/.env.example for the setting names. The voice and embedding features require verified weights from `python -m inference.download` with a writable PRETRAINED_DIR shared by the worker. A typed answer and character similarity remain available without the downloads.

## Evidence and credits

The [pitch](docs/pitch.pdf), [proposal](docs/proposal.pdf), [research protocol](docs/research.md), [draft report](docs/project_report.pdf), [presentation](docs/presentation.pdf), [demonstration guide](docs/viva_demo.md) and [AI declaration](docs/ai_declaration.md) document the academic work. Credits include [dataset authors](datasets/audit/licence_report.md), scikit-learn, Hugging Face, Whisper, MiniLM, Next.js, React, Lucide, DM Sans, Fraunces and FastAPI. The student team must add true names and contributions. Supply a working limited evaluator account privately once production passes. Never commit its password.
