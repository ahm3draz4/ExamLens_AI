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
