# Verification record · 16–17 December 2026

The first table records the initial environment on 16 December. See the final section for superseding checks.

## Test environment
Python 3.12 with the exported CPU models, FastAPI at 127.0.0.1:7860, Next.js 16 on Node 24. Browser and API tests used an isolated development instance on port 3157 with the SQLite and file adapters enabled. Only synthetic user accounts and a generated PDF were used in this test. A successful local case does not establish production behavior.

| ID / story | Procedure and expected result | Observed | Status |
|---|---|---|---|
| A1 / S1 | Register, reject duplicate, reject invalid credentials, enforce rate limit, revoke cookie on logout | HTTP 409, 401 and 429, protected requests denied after logout | Pass |
| A2 / S2 | Create, edit, reopen and delete subject. Repeat as another account | Persisted edits, unauthorized references returned 404 | Pass |
| A3 / S3–6 | Upload invalid/oversize inputs. Analyze repeated questions. Grade before and after reference entry | Rejected with 415/413 and 422, duplicates linked, graded after reference | Pass |
| A4 / S8–9 | Select another question with exclusions, store a rating, then delete the paper | Distinct question, second account denied, original history cleared on deletion | Pass |
| B1 / S1–6 | Chromium registration, subject creation, PDF extraction and review | Five questions, visible analysis, saved reference and written attempt | Pass |
| B2 / S7–10 | Typed viva, end session, rename user and sign in again | Two saved attempts and updated name visible at 360 px | Pass |
| P1 | Verify both checksums, reload predictors, test input schemas, PDF extraction, similarity, grade behavior, private API authorization and invalid audio | 12 Python tests passed including five CPU tests | Pass |
| Q1 | Build production, check TypeScript, lint app and audit dependencies | Build and lint passed, npm audit reported zero known vulnerabilities | Pass |
| R1 | Ask Kaggle to stage a minimized private bundle | Transfer blocked. No confirmed training receipt | Blocked |
| R2 | Load both Vercel URLs and exercise production workflows | Deployments READY, Cloud proxy rejected CONNECT before HTTP reached either URL | Blocked |
| R3 | Retry Cloudinary and Atlas | API secret mismatch and SRV DNS failure respectively | Blocked |

Three Node test suites passed with no skips. [API cases](../webapp/tests/api.test.mjs), [model tests](../ml/tests/test_cpu_models.py), [service tests](../inference/test_api.py), [browser journey](../webapp/tests/browser.py) and [screenshots](screens/) are supplied. The browser run covered Chromium at 1390 × 925 and 360 × 800. A temporary form submission before hydration was caught using a disposable synthetic account. The form now uses POST and waits for client readiness. A duplicate field in the inference schema failed the first web deployment. Removing the duplicate restored type checking and the Vercel build.

## Original follow-up plan
Run successful Whisper transcription, MiniLM semantic matching, failure injection for timeouts and malformed responses, scanned-page OCR, large paginated histories, every live endpoint, another browser, a slow network, a second physical device, mobile data and Wi-Fi. Observe at least five actual target users on the live link. Do not claim user impact from automated tests. The [frozen case study](evaluation/results.md) uses a subset of existing held-out results. The latest review policy uses only the validation set.

## Superseding acceptance evidence · 17 December

[Latest outcomes](../evaluation/test_results.json) and [production status](../evaluation/deployment_status.json) supersede the earlier R1–R3 observations. The hosted inference service passed 17 checks including Whisper, MiniLM, authorization and malformed requests. The original G05 synthetic contradiction was marked correct with a warning. The corrected deployed policy returned incorrect with mandatory review. The 30 local journey checks covered administration, cross-account denials, mobile, PDF, actual model outputs, a simulated microphone and corrected transcript. The subsequent live run confirmed authentication. Five-student research, physical devices, production OCR and timeout injection remain open.

## Browser follow-up after redeployment

The [public homepage checks](../evaluation/browser_checks.json) passed in Firefox 153 and Chromium 156. On separate single runs, Firefox took 2.30 s and Chromium with 150 ms simulated latency and 200,000 bytes/s download took 3.64 s to load with the headline visible and fonts ready. These are observations under different conditions. They establish neither comparative performance nor a Lighthouse score. Both captures show a desktop viewport. The live journey also checked 360 px. Physical devices and real mobile networks remain unverified.

## Production acceptance · 18 December 2026 PKT

The [live suite](../evaluation/production_journey.json) passed 30/30 after credential rotation. The [dedicated accounts](../evaluation/evaluator_checks.json) also passed independent browser tests. One sample answer omitted a deadlock condition yet was rated correct. P16 measures successful delivery of model feedback. Consult the held-out evaluation for quality. The original report, recording and storage error capture document the earlier checkpoint.

For reproduction from the repository root, set the two private test variables described in [operations](operations.md). Run `LIVE_EXAMLENS=1 python webapp/tests/journey.py` in a controlled testing window. The test uses synthetic accounts, a simulated microphone and a temporary shared question. On a managed proxy, provide the installed CA bundle through NODE_EXTRA_CA_CERTS so Playwright API requests trust the same CA as Chromium.
