# ExamLens AI · chronological record

Read the latest dated entries at the end first. Older entries preserve earlier observations. The third Kaggle job completed. Do not resubmit.

## Recovery checkpoint
- The remote main branch matched local commit 246ca90 after 64e62b8. The saved V3 report records 18,988 Parquet rows compared, 20,767 V3 rows and 735 exclusions. Originals remain outside Git.
- Recovered both CPU pipelines under ml/models. Each SHA-256 matched its sidecar and the digest in ml/results/*/metrics.json. Validation macro F1 was 92.32% for topics and 50.35% for grading. Previously recorded independent results were 89.15% and 45.97%. Confusion matrices and selection tables are saved. No retraining or new test-set evaluation at recovery.
- Kaggle account search found no matching dataset or notebook. Free GPU time available at check was 30 hours. Private staging and HF transfer being checked. Resume with the most recent checkpoint below, never blindly resubmit.

## Artifact checkpoint
CPU reports, charts and reproducibility code pushed in Git. Both weight files are private in this workspace. Hugging Face repo examlens-ai-cpu-v3 exists privately but signed LFS PUT hit proxy 403. Kaggle v3 staging timed out, no submission receipt. The network draft requires activation. Recheck remote status before any upload. Cloudinary returned 401, Atlas SRV lookup failed. Next, finish missing practice component and styles, validate grading and exercise real integrations.

## Application build
Finished the missing workspace practice flow, microphone capture, transcript review, adaptive progression, session summary and responsive style sheet. Next.js 16.5.2 production build and TypeScript passed. Database and file adapters use local-only storage during development. Production must never select these adapters. Cloudinary specifically reports API secret mismatch. Next run end-to-end and validation checks.

## Validation and service checkpoint
- The private HF repo lists all nine CPU metadata files, including both metrics and SHA-256 sidecars. The LFS weight objects still need transfer. Verified the private CPU backup at /workspace/artifacts/ExamLens_CPU_v3.tar.gz against disk.
- Staged a train/validation-only bundle and re-pinned the Kaggle notebook. No holdouts in scratch/kaggle-validation. Verified DistilBERT revision. No run or transformer scores yet.
- Selected validation decision weights [1, 1, 0.9] on 1,614 answers. Macro F1 50.35% to 50.47%, accuracy 51.36% to 50.99%. Added transparent reference checks and explicit review. Independent results remain those of the frozen CPU models.
- Three API suites passed on localhost with real model inference and development storage. Vercel team plan checked as Hobby. No paid hardware. Next verify browser and cloud deployments.

## Production build checkpoint
Vercel reports READY for the web deployment at https://examlens-ai.vercel.app and the inference deployment at https://examlens-ai-grader.vercel.app. Both aliases returned CONNECT 403 from the workspace proxy before reaching the sites, including outside the command sandbox. No live application pass. Vercel holds production secrets in sensitive environment settings. Cloudinary keys were withheld because the provider reported an API secret mismatch. MongoDB URI set on Vercel, authentication and connectivity there unverified.
Browser test passed on Chromium at 1390 and 360 px, including a generated five-question PDF, written and typed viva attempts, saved preferences, history after login and local persistence. 12 Python tests passed. npm audit reported no known vulnerabilities. Fixed pre-hydration form submission and duplicate TypeScript property before the successful deployment. Never treat the local SQLite adapter as proof of Atlas access.

## Quality checkpoint
Final local production build, TypeScript and ESLint passed. Evidence and limitations are in docs/testing_report.md. Re-run the private HF hash checker before any retry. Use the validation-only Kaggle workflow. Check the draft grants and vault error in BLOCKERS.md before claiming production readiness.

## Documentation checkpoint
The five-page proposal, pitch, ten-page report and ten presentation slides are in docs. The report and slides are drafts. The corrected study copy in /workspace/artifacts/ExamLens_study_guide.pdf preserves the original in ExamLens_AI_inputs. Real user research, approval and a live recording are outstanding. See TASKS.md, BLOCKERS.md and docs/operations.md.

Last Kaggle check after the validation-only upload timeout found zero matching datasets and zero matching kernels. No job identifier, GPU training result or transformer checkpoint exists. Next check the five pending domain grants against the active runtime. Re-read the Kaggle inventory and HF digests. If access is live, run the private pipeline exactly once and verify the two live URLs. Do not retrain CPU models or touch independent test sets.

## Handoff
The private weight backup was verified against both tracked metric hashes. The GitHub main branch holds source, synthetic screenshots and academic drafts. The manual GitHub workflow is supplied but has not been run. Use /workspace/artifacts/ExamLens_source.zip for the corresponding credential-free source export. Only the hosted builds have reached READY. Production acceptance remains open. The last local speech preference lint adjustment passed the local build after deployment.

## 17 December · recovery and training
Preserved main 3ff581a in a private Git bundle and archived deployment configuration. Rechecked CPU hashes and V3 manifests. HF reported 12/12 matching remote hashes. Verified Whisper and MiniLM downloads. Kaggle accepted private train/validation job 152844005, observed RUNNING. Do not submit again. Cloudinary ping passed. Updated sensitive Vercel settings and selected examlens explicitly for the TLS Atlas URI. Verify writes through production.

## 17 December · online services
Both private Hugging Face weight downloads matched SHA-256. Initial production PDF worker failed isolated imports. After passing trusted dependency paths, production extracted five questions. Production MiniLM, classification and grading responded successfully. Atlas DNS and TLS reached authentication on Vercel but Atlas rejected the password including after URI template normalization. Await corrected vault binding. V1 stopped before training with Kaggle DNS errors fetching Python packages. Downloaded and hashed the pinned base model, privately staged it with its Apache licence and launched offline version 2 of the same notebook only after ERROR.

## 17 December · speech and administration
Kaggle V2 metadata showed T4 but torch found no CUDA. GPU time used remained zero. Same kernel V3 now supports CPU last-block fine-tuning when no GPU is assigned. Check status before taking any action.
Cloudinary authenticated raw upload, signed retrieval with matching bytes and deletion passed. Unsigned CDN request blocked by workspace proxy. Separated Whisper from CPU and MiniLM after a Vercel package-size rejection. A real synthetic recording received a transcript via the hosted grader. Transcription errors require review. Added server-side admin gating by immutable account ID, anonymous feedback and usage totals, shared question editing and /how-it-works. Build, lint, TypeScript, 12 Python cases and three API tests passed locally. Keep the repository PRIVATE per owner. Owner reports Atlas update pending.

## 17 December · acceptance tests
Pushed worker and admin implementation through fcd654d to private main. Confirmed production inference on 17 checks, including Whisper and MiniLM. Chromium completed 30 local browser/API checks. The live landing, mobile layout, guide and safe error handling passed but production registration failed HTTP 503. Private evaluator setup is pending Atlas authentication. Recorded evidence in evaluation. No holdout scoring or duplicate running jobs.

## 17 December · submission checkpoint
Rendered and inspected the four-page IEEEtran conference report and ten-slide presentation. Narrated browser video runs 263.13 seconds. The live public pages and local signed-in workflows are individually labeled. Real microphone simulation and Whisper transcription are included. A production diagnostic identified a contradictory high-risk class on the synthetic reversed stack probe. Tightened review rules and verified validation macro F1 unchanged. Next check the latest worker regression, Kaggle state and vault changes before issuing private information.

## 17 December · regression and evidence
Reference-v2 returned incorrect with review for the oldest-first stack answer, direct negation and FIFO. All 17 production worker cases passed again. CPU model storage now has 19 of 19 remote hashes checked including model cards and matrices. Validated 78 documentation links and the machine-readable traceability matrix. Build logs show grader 368.87 MB and voice 381.89 MB. The Git repository remains private by explicit owner direction.

## Environment refresh and Kaggle completion · 17 December, 19:09 UTC
The replacement workspace reverted to 3ff581a. Recovered private main e6ec619 via fast forward, verified the existing job and retrieved all 17 output files, including trained safetensors, tokenizer, validation logits, matrices and training history. Kaggle version 3 ran the CPU fallback in torch 2.11.0+cpu. Two epochs took 1,296 and 1,294 seconds. Validation macro F1 was 41.38% then 46.65% on the identical 1,614 rows versus CPU 50.35%. The notebook reloaded and verified logits. An independent NumPy reload matched eight probes to a maximum absolute difference of 0.00000167. The private Hugging Face transformer repository verified 17/17 file hashes. Retain the CPU model. Do not submit another training job.
The Google Form is now readable, with email, eight required project fields and an optional notes field. The owner explicitly requested private GitHub visibility despite a public repository field. The updated 19-domain restricted network draft preserves the latest non-network settings. It has not been published by the agent. Vercel production was refreshed with the current normalized MongoDB URI. Authentication still failed in live logs. Rebuild handoff documents and demo from current evidence.

## 17 December · validation and artifact retention
Added a validation-only multi-reference MiniLM experiment. Its 50.33% macro F1 did not improve on the 50.35% CPU baseline or 50.47% review policy. It reloaded with identical classes. All 23 files in the private CPU archive including the experiment, and all 17 in the transformer archive matched remote digests. The independent sets were not evaluated again. Use the deployed CPU pipeline for formative review.

## 17 December · regression after environment refresh
Production inference passed all 17 checks including negation, ordering, paraphrases, semantic matching and synthetic speech. The website passed four public checks. Registration and independent login probes for both intended evaluator roles returned HTTP 503. No production accounts were verified. Cloudinary accepted an authenticated synthetic PDF, a signed download matched its bytes, unsigned retrieval returned 401 and deletion succeeded. This provider test does not verify the signed-in workflow.
Rebuilt and visually inspected the 4-page IEEEtran paper and 10 slides. The replacement MP4 is 264.2 seconds, with synthetic English narration, live public pages, a labeled local walkthrough and closing slides. Drive requires Google sign-in. The official form remains unsubmitted.

## 17 December · packaging checkpoint
Next.js production build, TypeScript, ESLint and npm audit passed. The public homepage passed in Firefox 153 and throttled Chromium 156. See evaluation/browser_checks.json. The updated report, slides and synthetic narrated video are retained under docs/submission/rendered. The private worksheet belongs only in the owner's handoff. Keep the repository private, do not submit the form, and preserve the 18 December 15:00 UTC source deadline. Resolve Atlas and test production accounts before any acceptance claim.

## 17 December 2026 · 19:37 UTC · SRV credential refresh
Resumed at 4cd4880. Updated MONGODB_URI on the existing Hobby web project. Two READY deployments reached Atlas. Both the normalized and literal percent-encoded credential returned authentication failed in runtime logs. Final registration and both evaluator login probes returned 503. The four public browser checks passed. Do not issue credentials or claim production persistence until a corrected database user is verified. Rechecked the existing Kaggle checkpoint digest and the deployed models endpoint against W02. Both matched. No retraining or worker changes. Retain the existing report and mixed live/local demo. The active network policy denied github.com with CONNECT 403. Saved a draft adding only github.com. Check main against the local commit before retrying a push.

## 17 December 2026 · 19:43 UTC · Atlas authentication
Confirmed webapp/lib/store.ts expects MONGODB_URI. On Vercel, refreshed that sensitive setting from mongodb with normalized delimiters, encoded password, explicit examlens database, TLS and authSource=admin. The production alias reached READY. Atlas still reported authentication failed. Both evaluator logins and student registration returned 503. No account, role, permission or persistence result is established. The cloud Node driver stopped at querySrv ECONNREFUSED. The Atlas console and GitHub returned proxy CONNECT 403. The saved network draft includes github.com, cloud.mongodb.com and account.mongodb.com. No authenticated Atlas session, Atlas management credential, laptop or vault editor was available. Verify the database user and credentials in Atlas, apply the refreshed binding, then redeploy and test. No records deleted or network allowlist changes made in Atlas.

## 17 December · 19:49 UTC · refreshed vault and restored GitHub
Pushed the previously pending commits through 8d681b7 and confirmed remote main. The updated vault URI no longer has template brackets. Verified one sensitive production MONGODB_URI binding, percent encoding and exact Node driver parsing. Latest web deployment reached READY with TLS and authSource=admin. Live runtime logs still reported authentication failed. Registration and both evaluator login requests returned 503. No evaluator credentials confirmed. Local driver querySrv timed out. The Atlas console now redirects to sign-in. A project administrator must verify the examlens database user on the correct cluster and synchronize a reset password with the vault. No model or media changes.

## 17 December 2026 · 20:06 UTC · production recovered
This supersedes earlier Atlas failures. Authorized Atlas service account authentication succeeded. Confirmed the project ID and cluster against the supplied project and URI. Reset the database password, limited the user to readWrite on examlens and scoped it to ExamLens. No Atlas network rules changed. Replaced the sensitive Vercel MONGODB_URI, redeployed, registered two dedicated accounts, set ADMIN_ACCOUNT_ID from the intended account and redeployed again. The application is live. The existing Personal Vault mongodb entry predates rotation. Do not overwrite the working Vercel binding with it. The owner must synchronize the vault before future environment rebuilds that use that entry.
All 30 production journey checks passed. Dedicated accounts passed role checks on the live application. A second independent browser session recovered the identical private PDF and both saved responses. The student received 403 from administration and the admin received 404 for the student PDF. See evaluation/evaluator_checks.json. Retained the demo data. Login details are only in the owner's private form worksheet outside version control. Report and video capture the earlier checkpoint and have not been regenerated. Keep the repository private until the owner approves publication.

## 17 December · StudyLens and site editor implementation
Preserved the last working deployment identifier privately before upgrading. Added server-authorized site drafts, publication, branding and account controls. New owner-scoped study materials use existing PDF extraction, Cloudinary and MongoDB. Generation uses extractive templates and a trained topic classifier. Generated items do not enter past-paper frequency counts. Local build and TypeScript passed. Production checks pending. Preserve Vercel settings during deployment.

## 17 December 20:36 UTC · StudyLens live checkpoint
The second build separated website controls from slow model health requests. Live tests persisted an unpublished draft, published an announcement, restored the prior homepage, rejected markup, denied student access and verified StudyLens. See evaluation/study_checks.json. The new mission covers free generative integration, advanced analysis, Professor and secure owner controls. No readiness index or planner. See ANTIGRAVITY_HANDOVER.md.

## 18 Dec 2026 · Professional upgrade build
Previous live checkpoint 504c44afac64f21c52527e21494ac914055ba7ae. Weighted topic evidence, StudyLens Professor, optional external adapters and Owner controls passed Next production build. Local synthetic browser checks passed for owner login, admin denial, confirmation, contrast, maintenance, flags, restore and audit. External generation and production owner remain unverified. Next deploy web and check the live roles.
Live Vercel a3b03b6bccf47f4280008dead49b87a688de1a40 READY. Both evaluator logins returned HTTP 200. Browser results in evaluation/professional_checks.json include denial of Owner reads and writes for both roles, topic evidence, persisted study materials and cited local Professor answers. No production Owner or external requests tested.
Production regression suite passed 30/30 on a3b03b6. Updated IEEE report (4 pages) and narrated demo (4:46, live StudyLens and CMS chapters alongside retained local chapters). Evidence in evaluation/production_journey.json. Next check local lesson guidance display and feature controls.
Follow-up build and targeted lint passed. Added visible local teaching guidance, source-checked Prepare and Improve prompts, suggested marks and Bloom levels, difficulty hints, configured weights in viva selection, server-side limits and privacy text. Next verify on Vercel.

## 18 December 2026 · Current production checkpoint
Web release 45d392f7df7397eed64d07a484ac739e92ab72e0 READY at https://examlens-ai.vercel.app. Git main also contains evidence and handover changes. Use git rev-parse HEAD to resolve the latest documentation revision. Both logins HTTP 200. Latest 17/17 live checks in evaluation/professional_checks.json cover access denial, topic priority, retrieval and source-linked questions. Earlier 30/30 production regression checks on a3b03b6, 21 StudyLens/CMS checks on the prior CMS release and 17 hosted worker checks are separate. No retraining. Active classification-cpu-v3-1f866038-6fa536 and grading-cpu-v3-5442a3f8-6fa536, pretrained MiniLM and Whisper, extractive Professor. Production build and changed-source lint passed. Two earlier image optimization warnings remain. Local synthetic Owner and Admin browser checks passed again including save, restore, maintenance, feature enforcement, contrast, audit and denial. Fixture-only adapter contract passed for consent, unsupported quote rejection, fallback, usage, cache and quota refusal.

Remaining work in order
1. Verify account ownership privately before enabling /owner. Test actual Owner login, CMS rollback, limits, role administration, audit and maintenance safely in isolation. Account listing capped at 1,000 and events at 2,000 per query. Limited theme and content controls. No complete provider billing or storage dashboard.
2. Resolve official provider access and free-only credentials. Benchmark academic correctness, reasoning, citations, JSON, latency and quota, then select primary/fallback. No live token, provider failure, quota concurrency or external teaching claims. Local retrieval and templates depend on explicit text. Semantic links use existing embeddings. Dependency cues, suggested marks and difficulty are heuristics. Out-of-domain teaching, derivation support, unit checking and personalized feedback remain limited.
3. Preserve private GitHub until explicit approval. Final report, slides and demo updated in docs/submission/rendered. Keep the form worksheet outside Git. Verify required student details and outstanding human evidence, arrange instructor repository access and manually share only report and demo on Drive. No automated form submission.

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

## 18 December 2026 · Production 817d7c7
Vercel READY at https://examlens-ai.vercel.app. Evaluator student and administrator login returned 200. Live Chromium StudyLens returned an exact PDF quote and cleared consent. Without consent, retrieval stayed local. Groq openai/gpt-oss-120b handled teaching and advisory feedback with unchanged saved grade. qwen/qwen3.8-27b returned solved questions and topic guidance. The topic check was run separately with a subject filter to isolate the synthetic paper. See evaluation/coaching_checks.json. Each selected model passed 4/4 synthetic checks, one batch per model. These are smoke tests only. No model training, grading threshold changes or holdout access.
Owner model and token controls passed local Chromium tests. Live student denied Owner access (403). Owner identity unbound. Google, mail and recovery disabled per live auth options. Gemini generation removed. OpenRouter unavailable (proxy 403 and missing private binding). Groq can switch between its two verified models. Reuse docs/operations.md for activation and test prerequisites. Report updated to four pages. Prior demo retained. No form submission.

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
