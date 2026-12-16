# ExamLens_AI environment verification

16 December 2026 · **Blocked** · No training, deployment, purchases or remote writes.

## Local checks

- The shell started in /workspace. Its visible entries were ExamLens_AI, library-files, scratch and shared. A temporary file passed write and readback and was removed automatically.
- Git 2.56.1 matched the GitHub origin for ExamLens_AI. Both git ls-remote origin and the HEAD query exited 0 with no refs. The work branch had no commits and the checkout contained only .git. Remote write access was not tested.
- No dependency manifest or app requiring AUTH_SECRET was present in the checkout, so no secret was generated.
- Python 3.12.14, Node.js 24.22.3 and npm 11.19.1 ran. System pip 26.2.2 works via python -m pip. Its direct launcher points at a missing build interpreter. The isolated environment provides working pip 25.0.1.
- Installed Python kaggle, huggingface_hub, pymongo, dnspython, cloudinary and requests. pip check passed. Node imports passed for mongodb, cloudinary and @vercel/sdk. These are service dependencies only. The setup script passed a repeat run using a writable npm cache and Kaggle configuration directory.

## Project files verified

The original upload is stored at `/workspace/ExamLens_AI_inputs/ExamLens_AI.rar` outside the Git checkout. It matched the uploaded file byte for byte (24,516,676 bytes). All 968 extracted files matched their RAR sizes and CRCs. From `/workspace/ExamLens_AI_inputs`, run `sha256sum -c --quiet SHA256SUMS` to recheck the original and extracted files.

Under `/workspace/ExamLens_AI_inputs/extracted/` the following are available.

- `AI_Full_Stack_Project_Guide(1).pdf` opened with readable text on all 36 pages.
- `ExamLens_Datasets/` contains 927 files. Both nested SemEval ZIPs passed CRC tests.
- `ExamLens_Prepared_v2/` contains 40 files. All 11 split CSVs had a readable header and first data row.

These checks establish storage integrity and access. Dataset quality and licensing were not assessed. No bundled scripts or notebooks were run and no files were sent to external services.

## Runtime bindings

All seven exact names were nonempty in the terminal. Run `source /workspace/.examlens/activate-examlens` in Bash to activate the environment. It maps Kaggle to KAGGLE_API_TOKEN, Huggingface to HF_TOKEN, mongodb to MONGODB_URI and vercel to VERCEL_TOKEN. CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET retain their names.

## Authenticated read attempts

The initial HTTPS attempts received proxy 403 responses. After the six domain grants took effect, read-only retests gave the following results.

| Service | Request | Result |
| --- | --- | --- |
| Kaggle | SDK authentication and accelerator quota | Passed with positive remaining GPU quota. No notebook launched, so actual GPU allocation is untested |
| Hugging Face | GET /api/whoami-v2 | Passed, HTTP 200 with account data |
| Vercel | GET /v2/user | Passed, HTTP 200 with account data |
| Cloudinary | Admin API ping with Basic authentication | HTTP 401 on repeated attempts. Authentication failed |
| MongoDB Atlas | PyMongo ping and authenticated user check | DNS failed before ping. Independent SRV lookup timed out |

## Recovery

Check that the three Cloudinary vault entries belong to the same active product environment and have Admin API access. Atlas requires working SRV DNS and a supported TCP route to its nodes. The domain grant alone has not resolved the DNS failure.

In this workspace, after activation, run `python /workspace/.examlens/verify.py` to repeat service checks.

## 16 December follow-up · supersedes initial setup

Git push succeeded and remote main was read back. The CPU exports passed digest verification. The HF private repository lists both reports and both sidecars. Weight upload is blocked. Kaggle authentication and quota passed. No matching dataset or notebook was listed after the upload timed out. Cloudinary identified an API secret mismatch and local Atlas SRV timed out. Vercel marked both deployments READY while cloud policy blocked the URLs. See [blockers](BLOCKERS.md) and [tests](docs/testing_report.md). A private AUTH_SECRET was generated. Test data and secrets are excluded from Git.
