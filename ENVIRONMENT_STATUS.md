# ExamLens AI environment verification · 17 December 2026

This page supersedes the 16 December setup notes. [Production inference checks](evaluation/worker_results.json) and [browser results](evaluation/production_journey.json) distinguish availability from acceptance.

| Service | Verified operation | Limits and remaining checks |
|---|---|---|
| Workspace | Read and write access in /workspace/ExamLens_AI. Node 24, npm 11, Python 3.12 and pip via python -m pip. Next build, TypeScript and lint passed. | Local development uses SQLite and private files. Production cannot enable these adapters. |
| GitHub | Git push and main readback. Authenticated repository lookup 200, anonymous page 404. | Private at the owner's request. Instructor access required. |
| Kaggle | API, 108,000 seconds free GPU allowance at first check, private data and notebook submission. | A requested T4 was absent. Version 3 completed two epochs on CPU. The validation checkpoint was retrieved and independently reloaded. |
| Hugging Face | Private model store. Matched 23/23 CPU and experiment files and 17/17 transformer files and independently downloaded both joblib files with matching SHA-256. | Restricted training inputs and weights stay outside Git. |
| Atlas | The URI selects TLS. Vercel reached authentication. The web application specifies the examlens database. | **Failed**. Authentication rejected after template normalization. Earlier workspace DNS resolution also failed. No production read, write or delete claimed. |
| Cloudinary | Ping, authenticated raw PDF upload, signed original retrieval with equal bytes and deletion passed. | Unsigned download denied with HTTP 401. Test through two signed-in production accounts after Atlas recovery. |
| Vercel | Hobby plan, sensitive production bindings, READY deployments for web, inference and voice. Read build events and runtime logs. | Live landing and inference respond. Registration 503 prevents production acceptance. |
| Google | Form opened. Inspected email, eight required questions and optional notes. | Drive redirects to Google sign-in. No submission, file upload or sharing change. |

Vault keys remain exactly `Kaggle`, `Huggingface`, `mongodb`, `vercel`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. The first four map internally to KAGGLE_API_TOKEN, HF_TOKEN, MONGODB_URI and VERCEL_TOKEN. All seven were present. Server and service secrets were generated independently and are excluded from Git. Rotate compromised secrets at their providers.
