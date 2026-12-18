# ExamLens AI · continuation record

Upgrade the live examination study platform with source-grounded teaching, evidence-weighted analysis and controlled administration. Private https://github.com/ahm3draz4/ExamLens_AI · main · /workspace/ExamLens_AI. Base 793bbd39dd39142170aae5739962e4271df91ea1. Use git rev-parse HEAD for the exact current checkpoint. Do not push or submit after 18 Dec 2026 15:00 UTC (20:00 PKT). Student submits the form. Keep private until explicit approval.

Next.js App Router, React and Node in webapp. Vercel https://examlens-ai.vercel.app and private FastAPI https://examlens-ai-grader.vercel.app with separate Whisper service. MongoDB examlens.users holds revision-controlled accounts, session digests, subjects, papers, questions, attempts, materials with page text, exams, issues and administrator site/draft/shared entries. usage holds expiring counts. Cloudinary authenticated raw PDFs, public brand media. Never disclose documents or credentials. See webapp/app/api/[...route]/route.ts for /api/auth, profile, subjects, papers, stats, history, questions, grade, viva, transcribe, admin, manage, study. Admin bound by ADMIN_ACCOUNT_ID. No verified owner ID yet. Never promote an evaluator or trust a self-asserted name or email.

Vault names Kaggle, Huggingface, mongodb, vercel, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET. Production MONGODB_URI is rotated. Do NOT overwrite it from the older vault URI. Preserve AUTH_SECRET, INFERENCE_TOKEN, INFERENCE_URL, VOICE_TOKEN, VOICE_URL and ADMIN_ACCOUNT_ID. Authorized operators use the private vault and existing Vercel project. No keys in chat, Git or logs. Models ml/models/topic_classifier and ml/models/answer_grader backed up on private Hugging Face. StudyLens uses templates, trained classification, existing grading, all-MiniLM-L6-v2-onnx-1110a243fd and faster-whisper-base.en-int8-3d3d5dee26. Do not retrain. Kaggle 152844005 completed on CPU and lost on validation.

Run cd webapp && npm ci && npm run check && npm run build. From repository root run python scripts/check_evidence.py. Deploy only tested web changes using bash ../scratch/final/deploy-study.sh in this environment or an authorized existing Vercel project with webapp as root. Keep existing production variables. Rollback identifier privately saved outside Git in ../scratch/final/pre-owner-deployment. Tests webapp/tests/journey.py and study_live.py need explicit LIVE_EXAMLENS=1 and private TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD, TEST_STUDENT_EMAIL, TEST_STUDENT_PASSWORD. Avoid simultaneous logins. Original 30 live and 17 worker cases passed. New study checks in evaluation/study_checks.json. Run in controlled windows. Keep credentials and raw inputs outside Git.

Report docs/submission/rendered/ExamLens_IEEE_Report.pdf and video docs/submission/rendered/ExamLens_Narrated_Demo.mp4. Working outputs ../artifacts/submission. Student must verify email, visibility, academic evidence, AI declaration, upload paper/video to Drive and submit personally. Updated presentation/report sources staged, live chapter capture and video assembly pending.
evaluation/study_checks.json
webapp/app/api/[...route]/route.ts
webapp/app/globals.css
webapp/app/page.tsx
webapp/app/privacy/page.tsx
webapp/components/Admin.tsx
webapp/components/Brand.tsx
webapp/components/Editor.tsx
webapp/components/Landing.tsx
webapp/components/Practice.tsx
webapp/components/Questions.tsx
webapp/components/Study.tsx
webapp/components/Workspace.tsx
webapp/components/client.ts
webapp/lib/auth.ts
webapp/lib/core.ts
webapp/lib/manage.ts
webapp/lib/notes.ts
webapp/lib/papers.ts
webapp/lib/practice.ts
webapp/lib/site.ts
webapp/lib/storage.ts
webapp/lib/store.ts
webapp/lib/study.ts
webapp/tests/study_live.py

## Professional build on 504c44afac64f21c52527e21494ac914055ba7ae
See PROJECT_STATE.md for test scope. New POST /api/teach and GET/POST /api/owner, GET /api/owner/health. MongoDB controls stores validated policy and revision history, events retains 90 days of safe activity, generationBudget counts conservative reservations per UTC day, generationSlots holds expiring leases. Accounts can carry operator, disabled and dailyCap fields. See webapp/lib/{control,policy,professor,intelligence}.ts. Usage summaries are bounded. Failed or concurrent reservations can consume quota. Provider-reported usage is distinct from reserved limits.
Owner setup requires verification of the existing personal account by its holder. While signed in check /api/profile user.id privately. Confirm it is neither evaluator nor the designated admin. Bind OWNER_ACCOUNT_ID in production Vercel and redeploy. Verify /owner and rerun role checks. No public escalation route.
Gemini gemini-2.5-flash and Groq openai/gpt-oss-120b are provisional adapter defaults, disabled. No eligible credentials or official model/free-tier verification here. Proxy denied official provider sites. After policy activation check docs and free-only eligibility before using GEMINI_API_KEY and GEMINI_FREE_CONFIRMED or GROQ_API_KEY and GROQ_FREE_CONFIRMED in private server bindings. Never enable paid usage. Test synthetic prompts, validate token metadata, quotas, fallback and grounding before choosing providers. Student consent required.
Modified paths for this checkpoint
webapp/app/[section]/page.tsx
webapp/app/api/[...route]/route.ts
webapp/app/globals.css
webapp/app/layout.tsx
webapp/app/owner/page.tsx
webapp/app/page.tsx
webapp/components/Auth.tsx
webapp/components/Editor.tsx
webapp/components/Landing.tsx
webapp/components/Owner.tsx
webapp/components/Professor.tsx
webapp/components/Questions.tsx
webapp/components/Study.tsx
webapp/components/Theme.tsx
webapp/components/Workspace.tsx
webapp/components/client.ts
webapp/lib/admin.ts
webapp/lib/ai.ts
webapp/lib/auth.ts
webapp/lib/control.ts
webapp/lib/core.ts
webapp/lib/intelligence.ts
webapp/lib/manage.ts
webapp/lib/notes.ts
webapp/lib/papers.ts
webapp/lib/policy.ts
webapp/lib/practice.ts
webapp/lib/professor.ts
webapp/lib/request.ts
webapp/lib/site.ts
webapp/lib/storage.ts
webapp/lib/store.ts
webapp/lib/study.ts
webapp/lib/tracking.ts
Live Vercel a3b03b6bccf47f4280008dead49b87a688de1a40 READY. Both evaluator logins returned HTTP 200. Browser results in evaluation/professional_checks.json include denial of Owner reads and writes for both roles, topic evidence, persisted study materials and cited local Professor answers. No production Owner or external requests tested.
New files webapp/tests/professional_live.py and evaluation/professional_checks.json. Use the same opt-in credentials as study_live.py with its synthetic material retained.
Production regression suite passed 30/30 on a3b03b6. Updated IEEE report (4 pages) and narrated demo (4:46, live StudyLens and CMS chapters alongside retained local chapters). Evidence in evaluation/production_journey.json. Next check local lesson guidance display and feature controls.
docs/submission/README.md
docs/submission/main.tex
docs/submission/presentation.py
docs/submission/produce.py
docs/submission/rendered/ExamLens_IEEE_Report.pdf
docs/submission/rendered/ExamLens_Narrated_Demo.mp4
docs/submission/rendered/ExamLens_Presentation.pdf
docs/submission/rendered/Narration.md
evaluation/deployment_status.json
evaluation/production_journey.json
evaluation/screenshots/production/admin.png
evaluation/screenshots/production/analysis.png
evaluation/screenshots/production/dashboard.png
evaluation/screenshots/production/history-mobile.png
evaluation/screenshots/production/history.png
evaluation/screenshots/production/home.png
evaluation/screenshots/production/mobile.png
evaluation/screenshots/production/reference.png
evaluation/screenshots/production/speech.png
evaluation/screenshots/production/upload.png
evaluation/screenshots/production/written.png
evaluation/test_results.json
Follow-up build and targeted lint passed. Added visible local teaching guidance, source-checked Prepare and Improve prompts, suggested marks and Bloom levels, difficulty hints, configured weights in viva selection, server-side limits and privacy text. Next verify on Vercel.
webapp/app/api/[...route]/route.ts
webapp/app/privacy/page.tsx
webapp/components/Professor.tsx
webapp/components/Study.tsx
webapp/lib/papers.ts
webapp/lib/practice.ts
webapp/lib/professor.ts
webapp/lib/study.ts
webapp/tests/professional_live.py

## 18 December 2026 · Current production checkpoint
Web release 45d392f7df7397eed64d07a484ac739e92ab72e0 READY at https://examlens-ai.vercel.app. Git main also contains evidence and handover changes. Use git rev-parse HEAD to resolve the latest documentation revision. Both logins HTTP 200. Latest 17/17 live checks in evaluation/professional_checks.json cover access denial, topic priority, retrieval and source-linked questions. Earlier 30/30 production regression checks on a3b03b6, 21 StudyLens/CMS checks on the prior CMS release and 17 hosted worker checks are separate. No retraining. Active classification-cpu-v3-1f866038-6fa536 and grading-cpu-v3-5442a3f8-6fa536, pretrained MiniLM and Whisper, extractive Professor. Production build and changed-source lint passed. Two earlier image optimization warnings remain. Local synthetic Owner and Admin browser checks passed again including save, restore, maintenance, feature enforcement, contrast, audit and denial. Fixture-only adapter contract passed for consent, unsupported quote rejection, fallback, usage, cache and quota refusal.

Remaining work in order
1. Verify account ownership privately before enabling /owner. Test actual Owner login, CMS rollback, limits, role administration, audit and maintenance safely in isolation. Account listing capped at 1,000 and events at 2,000 per query. Limited theme and content controls. No complete provider billing or storage dashboard.
2. Resolve official provider access and free-only credentials. Benchmark academic correctness, reasoning, citations, JSON, latency and quota, then select primary/fallback. No live token, provider failure, quota concurrency or external teaching claims. Local retrieval and templates depend on explicit text. Semantic links use existing embeddings. Dependency cues, suggested marks and difficulty are heuristics. Out-of-domain teaching, derivation support, unit checking and personalized feedback remain limited.
3. Preserve private GitHub until explicit approval. Final report, slides and demo updated in docs/submission/rendered. Keep the form worksheet outside Git. Verify required student details and outstanding human evidence, arrange instructor repository access and manually share only report and demo on Drive. No automated form submission.
BLOCKERS.md
README.md
docs/REQUIREMENTS_TRACEABILITY.md
docs/operations.md
evaluation/deployment_status.json
evaluation/professional_checks.json
webapp/tests/owner_local.py
webapp/tests/professor.test.mjs

## 2026-12-18T06:53:33Z · Add optional Google identity, transactional verification, recovery and staff TOTP
Base main 438b46f919980b3f3a2e9eced25972c3eea2338e. TypeScript and local isolated test passed including cooldown, five tries, expiry, one-use grant, old password and session denial, TOTP replay and recovery codes with simulated Brevo transport. Vercel production bindings missing. Google RS256 state nonce PKCE callback /api/auth/google/callback needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. No email-only linking. EMAIL_FROM and BREVO_API_KEY or RESEND_API_KEY enable codes and verification collection. Without them original registration remains active. Staff use Settings for optional enrollment. Production remains 45d392f. GitHub observed public independently. Official pricing hosts for email and console blocked. No personal browser session or owner ID. Next add review workflows.
webapp/app/api/[...route]/route.ts
webapp/components/Access.tsx
webapp/components/Auth.tsx
webapp/components/Owner.tsx
webapp/components/Workspace.tsx
webapp/components/client.ts
webapp/lib/auth.ts
webapp/lib/control.ts
webapp/lib/core.ts
webapp/lib/factor.ts
webapp/lib/identity.ts
webapp/lib/policy.ts
webapp/tests/identity.test.mjs

## 2026-12-18T06:55:42Z · Collect visitor feedback and route academic disputes to owner review
Base main 3b445f0984e092e49824a319911cf7a371a92eb6. GET and POST /api/owner/reviews, POST /api/reviews and /api/dispute. MongoDB reviews holds consent, moderation, issue pointers and test exclusions. Local tests passed for duplicate rejection, consent, authorization, correction and notification. Awaiting rollout. Next integrate workspace exports, inbox and grade safeguards.
webapp/app/api/[...route]/route.ts
webapp/app/globals.css
webapp/app/layout.tsx
webapp/app/page.tsx
webapp/components/Owner.tsx
webapp/components/Questions.tsx
webapp/components/Reviews.tsx
webapp/components/Study.tsx
webapp/lib/categories.ts
webapp/lib/reviews.ts
webapp/tests/identity.test.mjs

## 2026-12-18T06:59:30Z · Add study files, A4 export, notifications, analytics and grading checks
Base main b78f27cf58876b2ca966fdf95cfae4571602d5ad. Route /files, POST /api/organize for account embedded bookmarks, categories and notes, POST /api/visit for tab counts in events. Browser print to PDF. Build, TypeScript, 4 fixture tests and local Chromium owner moderation, maintenance and restore passed. Lint zero errors and three warnings. Deployment and production checks next. Rollback saved outside Git.
webapp/app/api/[...route]/route.ts
webapp/app/globals.css
webapp/app/layout.tsx
webapp/app/privacy/page.tsx
webapp/components/Auth.tsx
webapp/components/Owner.tsx
webapp/components/Questions.tsx
webapp/components/StudyFiles.tsx
webapp/components/Visit.tsx
webapp/components/Workspace.tsx
webapp/components/client.ts
webapp/lib/auth.ts
webapp/lib/control.ts
webapp/lib/core.ts
webapp/lib/identity.ts
webapp/lib/organize.ts
webapp/lib/papers.ts
webapp/lib/policy.ts
webapp/lib/practice.ts
webapp/lib/reviews.ts
webapp/lib/safeguards.ts
webapp/lib/study.ts
webapp/tests/identity.test.mjs
Production 758fc18 login checks passed. MongoDB serializes missing anonymous actor as null. Corrected synthetic receipt comparison and deferred feedback fields until needed. Local tests and build passed. Verify production again.

## Final rollout · 18 December 2026
Production web revision ec4ac5b83216861e0ad17da7f5734a736fb0c0ca READY. GitHub main observed public before this work, with no visibility change made here. This supersedes the older private status. Latest documentation hash via git rev-parse HEAD. Last known prior web release saved privately in ../scratch/final/pre-auth-deployment.
Live checks passed 30/30 in evaluation/production_journey.json and 15/15 in evaluation/activation_checks.json. Browser checks used synthetic evaluator data. Anonymous and registered test feedback was inserted and read back, excluded from analytics and publication. The temporary bookmark was restored. Regression coverage includes actual Atlas persistence, Cloudinary PDF byte comparison, cross-user denials, semantic links, written grading, microphone simulation with real transcription, viva and admin bank changes. A4 mock export verified through Chromium. No genuine student reviews or usability observations claimed.
The local Chromium test exercised Owner login, moderation, restricted admin access, maintenance, configuration restore and audit. Four isolated tests passed for simulated transactional delivery and recovery, TOTP, grading checks, feedback and provider adapters. Build passed. Lint reported no errors and three warnings. Google, production Owner, mail and external AI remain unconfigured. Email verification is conditional, original registration stays open. No live external benchmark, sender verification, receipt tracking, complete subject analytics or unique visitor measurement. Browser print is used for export. Review changes do not retrain models. Some actions such as saving notes require an explicit save. Study session resume reopens the latest practiced question. No full unfinished-exam autosave.
Working models unchanged. See docs/operations.md for deployment bindings and ANTIGRAVITY_PROMPT.txt for the next exact actions. First confirm private owner identity. Then activate and verify each credentialed service independently. Existing paper, slides and video retained. Worksheet and archives are outside Git in ../artifacts/submission. Student must check university details and remaining human evidence and upload and submit personally.
BLOCKERS.md
README.md
docs/REQUIREMENTS_TRACEABILITY.md
docs/operations.md
evaluation/activation_checks.json
evaluation/deployment_status.json
evaluation/production_journey.json
evaluation/screenshots/production/admin.png
evaluation/screenshots/production/analysis.png
evaluation/screenshots/production/dashboard.png
evaluation/screenshots/production/history-mobile.png
evaluation/screenshots/production/history.png
evaluation/screenshots/production/home.png
evaluation/screenshots/production/mobile.png
evaluation/screenshots/production/reference.png
evaluation/screenshots/production/speech.png
evaluation/screenshots/production/upload.png
evaluation/screenshots/production/written.png
evaluation/test_results.json
webapp/tests/activation_live.py

## Gemini connection preparation · 18 December 2026
Base 823560e. Production ec4ac5b remains on local retrieval. No private Gemini binding in the current cloud environment or Vercel. Google models endpoint returned 403 without credentials. Real inference remains unverified. No chat credentials copied into tools or source. Rotate any key previously shared in chat.
Changed webapp/lib/control.ts and webapp/lib/professor.ts for opt-in bootstrap, response schema and usage accounting. Build, type check, targeted lint and three simulated tests in webapp/tests/professor.test.mjs passed. New webapp/tests/gemini-probe.mjs refused missing credentials before sending a request.
Next bind a replacement GEMINI_API_KEY privately, confirm free-only project status and set GEMINI_FREE_CONFIRMED=true. From webapp run node --use-env-proxy --use-system-ca tests/gemini-probe.mjs gemini-3.8-flash. Only after verified success configure the private key, confirmation and GEMINI_VERIFIED_MODEL with the passing model ID in Vercel Production. Redeploy and test consent, citation and token usage with synthetic material. Existing saved Owner settings override bootstrap.

2026-12-18T07:25:31Z · Vercel production 3ec9f473652d109dbaba25a8e733a67eedee747b READY on https://examlens-ai.vercel.app. Home, both evaluator logins, dashboard and StudyLens returned 200. Synthetic answer matched source. External generation disabled. Neither Vercel nor this cloud instance had a Gemini key binding. Next follow the Gemini preparation steps above. Local deployment note only. Remote Git authentication unavailable during this check.

## 18 December 2026 · Live Gemini eligibility check
Production 3ec9f473652d109dbaba25a8e733a67eedee747b remains live. GEMINI_API_KEY present in cloud. Authenticated model list HTTP 200. Google returned HTTP 403 on generation, reporting that the current project is ineligible for the free tier. Gemini 3.8 Flash, 2.5 Flash and 2.5 Flash Lite did not generate. No key promoted to production. Do not enable billing. Use an eligible free project or alternative free provider only after verification. Student login, homepage, dashboard and cited local Q&A passed. Browser language unchanged. Updated webapp/tests/gemini-probe.mjs with a sanitized eligibility diagnostic verified with an isolated 403 fixture, plus BLOCKERS.md and evaluation/deployment_status.json. No runtime change.

## 18 December · Groq discovery and benchmark
Base 8fd1e4c. Groq Free confirmed by account holder. The available Groq_Api_key authenticated and maps to GROQ_API_KEY. Live synthetic results in evaluation/free_benchmark.json with scripts/free_benchmark.py. GPT-OSS 120B and Qwen 3.8 27B each passed four rubric checks. GPT-OSS 20B echoed the prompt, gave an invalid calculation and missed question and citation constraints. Rubric tightened after inspection to require actual division and reject an echoed instruction. This is one synthetic batch per model, not held-out accuracy. Use 120B for detailed reasoning and feedback, Qwen for efficient question generation and topic breakdowns. OPENROUTER_API_KEY absent. Proxy 403 for openrouter.ai. Restricted draft saved for review. Do not enable paid routes. Production still 3ec9f47. Next deploy consent-gated adapters.

## Verified Groq build on 6d1e8e1 · 18 December
Both live Groq adapter preflights returned the correct speed with an exact source citation and provider-reported usage. GPT-OSS 120B 317 input / 85 output. Qwen 3.8 27B 242 / 84. Build passed, six isolated tests passed, lint zero errors and three warnings. POST /api/teach covers Teach, Prepare, Ask, Improve, Topic and Grade. Separate consent, per-account caches, daily reservations and bounded fallback. Legacy Gemini config migrated, Gemini generation removed. Groq production requires GROQ_API_KEY, GROQ_VERIFIED_MODEL and GROQ_FREE_CONFIRMED. OpenRouter needs OPENROUTER_API_KEY and OPENROUTER_VERIFIED_MODEL ending in :free, a zero-price live catalog check and no paid routing. Only simulated OpenRouter checks passed. Next bind verified Groq credentials privately and verify live. Modified paths below.
evaluation/free_benchmark.json
webapp/app/privacy/page.tsx
webapp/components/Owner.tsx
webapp/components/Practice.tsx
webapp/components/Professor.tsx
webapp/components/Questions.tsx
webapp/lib/control.ts
webapp/lib/policy.ts
webapp/lib/professor.ts
webapp/lib/providers.ts
webapp/tests/professor.test.mjs
webapp/tests/provider-probe.mjs

## 18 December 2026 · Production 817d7c7
Vercel READY at https://examlens-ai.vercel.app. Evaluator student and administrator login returned 200. Live Chromium StudyLens returned an exact PDF quote and cleared consent. Without consent, retrieval stayed local. Groq openai/gpt-oss-120b handled teaching and advisory feedback with unchanged saved grade. qwen/qwen3.8-27b returned solved questions and topic guidance. The topic check was run separately with a subject filter to isolate the synthetic paper. See evaluation/coaching_checks.json. Each selected model passed 4/4 synthetic checks, one batch per model. These are smoke tests only. No model training, grading threshold changes or holdout access.
Owner model and token controls passed local Chromium tests. Live student denied Owner access (403). Owner identity unbound. Google, mail and recovery disabled per live auth options. Gemini generation removed. OpenRouter unavailable (proxy 403 and missing private binding). Groq can switch between its two verified models. Reuse docs/operations.md for activation and test prerequisites. Report updated to four pages. Prior demo retained. No form submission.

Release evidence and reproduction files

- BLOCKERS.md
- README.md
- docs/REQUIREMENTS_TRACEABILITY.md
- docs/operations.md
- docs/submission/main.tex
- docs/submission/rendered/ExamLens_IEEE_Report.pdf
- evaluation/coaching_checks.json
- evaluation/deployment_status.json
- scripts/free_benchmark.py
- webapp/tests/coaching_live.py

## 18 December 2026 · Owner redeployment
Production OWNER_ACCOUNT_ID bound privately to the holder-supplied profile, distinct from both evaluators. Vercel READY, /owner HTTP 200. Both evaluators signed in and received 403 from GET /api/owner. Holder must confirm dashboard access in their own session and should enable an authenticator. Email ownership unverified.

## Owner-only production reset · 18 December 2026

The account holder confirmed permanent removal. Atlas readback showed one Owner account, down from 25, with its password hash unchanged and no learning records. The reset cleared feedback, verification challenges, event history and usage counters. Cloudinary confirmed zero authenticated ExamLens PDFs after four removals. New activity can create new counters. Public registration is paused under Owner controls. Both retired evaluator logins returned 401, registration returned 403 and the live login page returned 200. The Owner must sign in again. Personal sign-in was not tested. The temporary maintenance deployment was removed. Shared publishing now uses the Owner and the live catalog excludes built-in examples. Earlier evaluation evidence is historical. Do not recreate shared accounts, run seeding scripts or submit former credentials without new instructions.

## Private student trial · 18 December 2026

One new student was authorized after reset. Public sign-up remains closed (403). Previous evaluator accounts remain retired. A fresh Chromium login verified student role, Owner denial (403), three subjects, three two-page PDFs, 18 referenced practice questions, zero attempts and StudyLens access. The temporary invitation deployment was removed. Keep the private login file outside source control and submission archives. Do not reseed or overwrite the student's work. The live generator now deduplicates questions at selection. Four tests passed via node --test tests/professor.test.mjs under webapp, plus npm run check.

## Owner portal correction · 18 December 2026
Separate server-authorized routes under /owner. Public signups remain closed, one private trial remains. Event tracking covers privacy-limited page views, browser sessions and learning events, without historical estimates. OpenRouter key authenticated via Openrouter_API_Key and maps internally to OPENROUTER_API_KEY. Live z-ai/glm-5.3:free passed four synthetic checks and a separate exact-citation adapter probe. Groq remains primary. Paid fallback and Gemini generation remain disabled. See evaluation/free_benchmark.json. Earlier OpenRouter availability notes are historical.

## Owner portal deployed · 18 December 2026
https://examlens-ai.vercel.app/owner uses the existing server session, role guard and database. See webapp/lib/portal.ts for all 16 destinations and docs/operations.md for measurement limits. Vercel READY. Production checks in evaluation/portal_checks.json cover anonymous redirects, student restrictions, page-view and visible-time writes, closed registration and enabled external policy. The test student was signed out. No production Owner credentials were used. Successful Owner sign-in and editing in production require the holder's private session. Do not request credentials, change roles or create an alternate sign-in. Local Chromium passed 16 pages, mobile layout, traffic readback, privilege checks, save and restore, audit and secure logout. Eight isolated tests passed. Configured Groq primary and zero-price z-ai/glm-5.3:free fallback. Automatic fallback verified using simulated provider failures only. No training or form submission.
