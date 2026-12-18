# Recovery and deployment

Read PROJECT_STATE.md, check the active branch and inspect remote job state. Source /workspace/.examlens/activate-examlens to map Kaggle, Huggingface, mongodb and vercel to KAGGLE_API_TOKEN, HF_TOKEN, MONGODB_URI and VERCEL_TOKEN. Cloudinary names are unchanged. Keep shell tracing off. Production secrets are separate from the ignored local files.

## CPU artifacts

The private model archive and original data stay outside Git. Load joblib only from a trusted source. Check each file against the committed sha256 field in its metrics.json. Use Python 3.12 and ml/requirements.txt. The V3 manifest and quarantine policy live under datasets/audit. The original runs used train_topic_classifier.py and train_answer_grader.py with --splits pointing to the V3 splits directory. They evaluate the holdouts after selection. Do not rerun them for tuning or reconnecting. The validation-only script uses the fitted model.

    /workspace/.infer/bin/python ml/scripts/validation_review.py /workspace/ExamLens_AI_inputs/ExamLens_Prepared_v3
    /workspace/.examlens/bin/python scripts/sync_models.py

With network access, scripts/sync_models.py --push transfers only missing or changed artifacts to the existing private model repository and rechecks hashes.

## GPU job

The notebook is ml/notebooks/04_train_answer_grader.ipynb. Run ml/kaggle/private_run.py in the activated service environment with one action. Always check the account and scratch/kaggle-validation for a receipt and submission lock first. An inaccessible kernel is not proof of absence.

1. Check quota and account inventory. Use only free GPU time. If the private dataset is absent, run upload once. Staging validates V3 hashes, removes metadata, checks for contact patterns and bundles only 7,659 training and 1,614 validation rows with attribution.
2. Check data until the private dataset is ready. Only then use submit once. A lock guards against duplicates. Preserve the lock until remote state is known.
3. Monitor status. Use download only after COMPLETE. The notebook retains the best checkpoint, tokenizer, preprocessing metadata, history, validation confusion plot, temperature, latency and dependency versions. Inspect failed runs and any checkpoints before retrying.
4. Run scripts/compare_transformer.py against the downloaded output folder to validate the cohort hash and compare macro F1 with the CPU validation baseline. Verify reload and inference equivalence separately. Keep final tests sealed.

## Service checks

The worker reads only INFERENCE_TOKEN from webapp/.env.local. The cloud workspace has /workspace/.infer for ML and /workspace/.examlens for provider tools. Install ReportLab and Playwright for the evidence scripts and supply system Chromium. Use a disposable local development database.

    python -m unittest inference.test_api ml.tests.test_cpu_models
    python webapp/tests/browser.py
    cd webapp
    TEST_ORIGIN=http://127.0.0.1:3157 TEST_INFERENCE=1 npm test
    npm run check
    npx eslint app components lib
    npm audit
    npm run build

Stop development before building in the same directory. In PowerShell set TEST_ORIGIN and TEST_INFERENCE with the environment variable provider. Tests use synthetic accounts. Never run them against real users.

## Production

Deploy webapp as the Next.js project root. The current deployment used Vercel's API on the Hobby plan. No automatic Git integration is assumed. Set AUTH_SECRET, MONGODB_URI, INFERENCE_URL and the matching worker INFERENCE_TOKEN as sensitive settings. Add Cloudinary bindings only after the Admin ping succeeds. Keep EXAMLENS_LOCAL off. Redeploy after environment changes.

The Python CPU service was submitted separately with api/index.py importing inference.main.app, a catch-all rewrite, the inference package, sklearn loader, trusted model directories and minimal Python dependencies. The full-service option is the Dockerfile in inference with repository root build context. It requires approved model download access and private image storage. The Vercel worker does not bundle Whisper, MiniLM, Tesseract or FFmpeg. Verify health and authenticated predictions before opening for student use. Check quotas, ownership, file persistence, deletion and grading.

## 17 December deployment update

This section supersedes the initial two-service instructions. The website uses the Next.js project in webapp. Configure MONGODB_URI for a database user with appropriate access to examlens and a TLS-enabled Atlas route. Add all three Cloudinary settings, AUTH_SECRET, INFERENCE_TOKEN and INFERENCE_URL as sensitive production values. Rebuild when values change. Register an ordinary dedicated account first, verify its identity from its own authenticated profile, and set ADMIN_ACCOUNT_ID to that immutable server-generated ID. Redeploy, verify admin login and reject a second user at both /admin and /api/admin. Unset that ID to revoke authority. No registration field or profile property can assign this role.

Vercel functions use inference/production/vercel.json. Package grader_entry.py as api/index.py, grader.txt as requirements.txt, the inference Python modules, ml/scripts/examlens_models.py and trusted private CPU models in their original paths. For voice use voice_entry.py and voice.txt with inference/voice.py, speech.py, transport.py, download.py, schemas.py and the package initializer. Set a separate INFERENCE_TOKEN on voice and the same value as VOICE_TOKEN on the grader. VOICE_URL is the HTTPS production voice alias. The web-to-grader token is different. Split functions because the combined build exceeded the deployment package limit. MiniLM and Whisper download pinned, digest-checked weights to temporary runtime storage. Cold starts may take longer. Tesseract is a local option. Do not enter secrets into logs. Check actual status through health, authorized /models, examples, and a signed-in journey.

For a new private Kaggle environment only, stage the Apache-licensed base using `python ml/kaggle/stage_base.py --upload` before submitting the grading notebook. Verify both private dataset versions. The offline job uses the installed image libraries and records actual versions. The CPU fallback freezes embeddings and five encoder blocks. Existing job 152844005 has a submission lock and must be checked via status, never submitted anew on resume. No holdout data belongs in a training job.

The inference tests take INFERENCE_TEST_PORT. Run scripts/verify_worker.py only with an authorized operator token supplied securely. webapp/tests/journey.py takes TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD from a private test environment and uses localhost:3160 by default. Set TEST_PORT for other local ports. LIVE_EXAMLENS=1 explicitly opts into registrations against the named production site. The test creates synthetic accounts and adds, edits and removes a temporary shared entry. Use a controlled test window. Never pass evaluator passwords on command lines.

## Completed training and reproduction

The third Kaggle version finished on CPU. Preserve the submission lock. With the original private output directory and staged training archive, run the following from the repository root. The independent verification uses NumPy, SciPy, tokenizers and safetensors. The sync command writes only missing or changed allow-listed files to private Hugging Face storage and requires the authorized account.

    python scripts/compare_transformer.py ../scratch/kaggle-validation/outputs
    python scripts/verify_transformer.py ../scratch/kaggle-validation/outputs ../scratch/kaggle-validation/dataset/examlens_grading_v3.zip
    ../.examlens/bin/python scripts/sync_transformer.py ../scratch/kaggle-validation/outputs

For a fresh reproduction of the multiple-reference experiment, pass the prepared dataset root and an unused output path to ml/scripts/semantic_candidate.py. The script reads only train and validation. It needs the verified encoder from inference/similarity.py. Compare its output metrics with ml/results/answer_grader/semantic_validation.json. Never load an untrusted joblib file. The private archive also holds ml/models/semantic_candidate/semantic_candidate.joblib. This optional experiment is excluded from the website.

Run python webapp/tests/public_pages.py with system Chromium and Playwright Firefox installed. In a managed proxy environment, FIREFOX_CA may specify the path to the installed workspace CA for a temporary NSS profile. It requires certutil. TLS verification stays enabled. The timings describe one navigation each, including font readiness.

## Professional features

Run node --test tests/professor.test.mjs in webapp for synthetic provider contracts. Test privileged settings on an isolated disposable SQLite development instance only. Bind EXAMLENS_LOCAL=1 and distinct OWNER_ACCOUNT_ID and ADMIN_ACCOUNT_ID to two synthetic accounts. Start npm run dev -- -H 127.0.0.1 -p 3160 there. Supply TEST_OWNER_EMAIL, TEST_OWNER_PASSWORD, TEST_ADMIN_EMAIL and TEST_ADMIN_PASSWORD privately to python tests/owner_local.py with EXAMLENS_LOCAL=1. This changes and restores policy. Check audit and current settings after an interruption. Never run maintenance tests against active learners.

The production opt-in tests in webapp/tests/professional_live.py use dedicated synthetic accounts and the retained deadlock material from study_live.py. These tests invalidate existing evaluator sessions. Run sequentially. See ANTIGRAVITY_HANDOVER.md for the service binding and deployment procedure.

## Access and review rollout

Use only private production bindings. Never copy the older Vault URI over the working Atlas connection. Keep local test secrets out of Git. The production web source is in webapp. Build with npm run check and npm run build there.

- **Google** Create an external web OAuth client for ExamLens AI with origin https://examlens-ai.vercel.app and redirect https://examlens-ai.vercel.app/api/auth/google/callback. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET together. The server requests openid, email and profile, checks PKCE, state, nonce, signature, issuer, audience, time and verified email. Google accounts use a unique subject. Existing password users must use their original login. There is no automatic or self-service link. Staff Google login is disabled.
- **Mail** Use EMAIL_FROM with one verified provider on a confirmed free account. BREVO_API_KEY takes precedence over RESEND_API_KEY. Do not use a provider sandbox address. Validate delivery to a separate authorized student mailbox before relying on it. Configuration enables verification for new password registrations. With no sender, existing registration stays available and email recovery stays disabled. Legacy accounts retain access. Staff self-service email reset is blocked. Provider acceptance does not establish inbox delivery. Owner settings cover display name, support text, recovery availability and daily budget.
- **Owner** The private OWNER_ACCOUNT_ID binding is already configured. Use /owner/security for authenticator setup and step-up confirmation. Check /owner/settings for maintenance, signup, academic defaults, upload limits and preferences. The Owner profile menu signs out. Keep registration closed until explicitly authorized. Never reuse retired logins. Run webapp/tests/owner_local.py only on an isolated SQLite development instance.
- **Study and review** /files saves subject notes, semesters, tags and bookmarks. Practice results save automatically. Use Print / Save as PDF in a modern browser with A4 CSS support. The print preview reflects filters. /api/reviews accepts feedback, /api/dispute accepts a student-owned pointer and /api/owner/reviews handles protected moderation. Release only consented anonymous feedback after checking for identifying text. Review corrections affect individual records and do not train models.
- **Analytics** POST /api/visit accepts the page, random browser and tab UUIDs, coarse screen class, referral class and optional visible milliseconds. Identifiers are hashed on the server. Browser ID expires after 90 days. Tab sessions renew on navigation after 30 minutes of inactivity. Counts can include automation. Conversion uses linked registrations within the selected dates. Do Not Track disables the visitor beacon. The time index and TTL support 90 days. Ranges show at most 20,000 events and 1,000 accounts. Review summaries exclude test and archived records from the latest 1,000 submissions. Daily, Monday-week and calendar-month token groups reflect the selected UTC range. Missing provider usage stays unavailable. Account totals reflect current records.
- **Generation** Production Groq Free uses server-only GROQ_API_KEY, GROQ_FREE_CONFIRMED=true and GROQ_VERIFIED_MODEL=openai/gpt-oss-120b. Confirm the free plan before binding. See https://console.groq.com/docs/rate-limits. Gemini is disabled. If a saved Owner policy exists, review it before activation. AI Control Center selects providers and models. Token Usage controls budgets. Without consent the app retrieves locally. External feedback never overwrites a grade.
- **Reproduction** Run GROQ_FREE_CONFIRMED=true python scripts/free_benchmark.py openai/gpt-oss-120b qwen/qwen3.8-27b with requests and a private free key. Each model appends one synthetic batch. Under webapp, run node tests/provider-probe.mjs MODEL_ID with the same environment. For a dedicated synthetic evaluator with the demo chapters PDF, revision worksheet and bank-3 stack attempt only, run LIVE_EXAMLENS=1 python webapp/tests/coaching_live.py from root with TEST_STUDENT_EMAIL, TEST_STUDENT_PASSWORD, HTTPS_PROXY, Chromium, Playwright and reportlab. Consumes up to four successful calls plus possible retries. Do not run on personal accounts.
- **OpenRouter** Vercel uses sensitive OPENROUTER_API_KEY and OPENROUTER_VERIFIED_MODEL. The original Openrouter_API_Key is mapped internally. The verified fallback is z-ai/glm-5.3:free. Check the price catalog before requests, prohibit paid routing and keep Gemini disabled. Save model changes under /owner/models before using its synthetic tests. Both tests consume free quotas.
- **Tests** From webapp run node --test tests/identity.test.mjs tests/professor.test.mjs. The identity test uses isolated SQLite and simulated mail. From the repository root run python webapp/tests/activation_live.py with the evaluator environment described above, PyMuPDF and Playwright. It creates flagged synthetic records and restores the temporary bookmark. Run outside assessment sessions.
