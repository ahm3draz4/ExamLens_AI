# ExamLens AI academic requirements

**Review date** 16 December 2026 · **Source** *From Idea to Live AI App*, 36 pages, including Appendices A–C. Page references use the printed page numbers.

**Current evidence** See the [test record](testing_report.md), [model cards](model_cards.md), [deployment notes](operations.md) and [known limitations](../evaluation/known_limitations.md). Production acceptance and participant evidence remain pending.

## Proposal and approval

| Guide pages | Target | Acceptance evidence | Current evidence |
|---|---|---|---|
| 4–7, 10, 12 | `docs/research.md` | Identify a specific student group with weekly or daily pain. Keep a seven-day diary, aim for 15 problems, shortlist three, interview at least five real target users. Record frequency, cost, workarounds and consent for recording or quotes. | Concept only. Interviews pending. |
| 6–7, 12–14 | `docs/pitch.md` | One page with one-line pitch, user, interview evidence, three or more alternatives including manual work and ChatGPT, gap, AI task, Must/Should/Could/Won’t scope and score. Bring two backup ideas. | Draft and two backups |
| 7, 14, 33–34 | `docs/proposal.md` and proposal PDF | Complete the 4–6 page Appendix A proposal and scored table below. | Five-page draft |
| 15, 29, 31 | Approval record | Record instructor decision and any revision deadline. No development marks before approval. After approval, changing the idea needs written permission before midterm. Removing a Must needs written permission. A shared idea needs approval and a distinct approach or audience. | Approval unverified |
| 15–17 | `docs/design.md` | Commit user stories with testable acceptance criteria, mobile-first wireframes of every screen, architecture diagram, schema with fields and relationships, and API table with methods, routes, purposes and access rules. | Draft available |

**Appendix A** includes title, one-line pitch, student names and IDs, quantified problem and interview quotes, one persona (name, age, situation, device, language, goals and frustrations), alternatives and gap, a 5–8 step user flow, AI technique, model, input, output, verification, use, evaluation and target level. Include all four scope priorities, stack and Vercel hosting, architecture diagram, data use, protection, sources and licences, top three risks with fallbacks, weekly timeline and scored test. Keep personal information in the private submission copy.

**Idea Quality Test** Score each criterion 0 (no), 1 (partly) or 2 (clearly yes) with evidence. Submit only with **at least 12/16 and no zero on 1, 3 or 7**. The eight criteria are (1) real user, (2) frequent pain, (3) essential AI, (4) more than one AI call, (5) data and memory, (6) actionable output, (7) feasibility and (8) differentiation. Explain what disappears when AI is removed and what a single chatbot message cannot do.

## Live product

| Guide pages | Target | Acceptance test | Current evidence |
|---|---|---|---|
| 4–6, 10, 15–18, 31 | `webapp/app/api/`, `inference/` | Trace a paper through analysis, targeted practice and saved feedback. React UI calls the Node.js backend, which owns business logic, AI and database access. Document any separate Python inference service. | Local B1, B2 |
| 5, 19, 24–25, 35 | Auth routes, protected pages and data queries | Register, log in, refresh, log out and log back in. Redirect unauthenticated users. Use trusted auth or bcrypt cost ≥10. Rate-limit login attempts. Verify user B cannot read or change user A’s resources, including via modified IDs. | A1 and A2 passed locally |
| 5, 20, 25–27, 35 | Subjects, papers, history, dashboard, profile | Create, list, inspect, edit and delete the main entity. Search or filter paginated history. Verify stored AI results, chart data and edited preferences after re-login. Reuse database connections and index common filters. Check private uploads persist away from serverless disk. | Atlas and Cloudinary blocked in recorded checks |
| 19–24, 32 | Analysis and viva routes | Validate identity, ownership, file type, size, fields and per-user daily AI limit before inference. Prepare context, call model, validate structured output, store input reference, result, model/version and time, then present actionable results with feedback. Test low confidence, invalid output and timeouts. | Local A3, A4. Failure injection pending |
| 19–25, 35 | Server validation, privacy page and repository | Test every endpoint, reject unexpected uploads, treat documents as data, explain retention, minimize data sent to AI, and return safe errors. Check history for secrets, ignore local environment files and dependencies, track a names-only `.env.example`. Run npm audit, address critical issues, format and lint. | A1–A4 and Q1. Live checks pending |
| 20, 25, 35 | Landing page and data screens | A newcomer understands purpose, audience and first step in 10 seconds. Demonstrate loading, empty, success and error states, with no blank screens or raw errors. Test at 360 px and on laptop. Lighthouse performance and accessibility of 80+ are targets. | Chromium screenshots at two widths |
| 5, 18, 20, 26–27, 29, 35 | GitHub and public Vercel production URL | Show steady, genuine commits from each contributor. Test previews before merging. Deploy early, redeploy after environment changes, and verify all promised features including Must and Should on production without a local server. Maintain service and quotas until results. | Git push verified. Two Vercel builds ready. Live access blocked. |

## Evaluation evidence

**AI depth** Pages 21, 30 and 31 set Level 2 as the minimum and Level 3 as the target for full AI marks. The Level 4 bonus requires custom training or fine-tuning, measured accuracy and a feedback loop. ExamLens proposes two trained models. Their number and target F1 scores are project choices. Show how verified feedback improves the product.

| Guide pages | Target in `docs/testing_report.md` | Required evidence | Current evidence |
|---|---|---|---|
| 24–25 | AI evaluation | Freeze 20–50 real inputs with correct expected outputs **before prompt tuning**. Run all cases, compare versions, report accuracy or 1–5 quality ratings for generated text, failures, changes and language or input-quality limitations. Keep final model test sets independent. | Frozen EL-1 subset and model reports |
| 25–26 | Functional and API tests | For every story include ID, case, steps, expected, actual and result, including invalid and edge cases. Provide test files or collection and results for every endpoint, including unauthorized and invalid requests. | A1–A4 and B1–B2. Partial |
| 25, 31 | User testing | Observe at least five real target users silently on the live application. Record consent as needed, confusion, findings and resulting changes. This is a separate activity from discovery interviews. | Pending |
| 5, 25, 35 | Browser and device tests | Capture screenshots on phone and laptop, Chrome and a second browser, and a throttled connection. Before each deadline check another device and network, covering mobile data and Wi-Fi. | Chromium local only |
| 5, 35 | Production acceptance | Use a new account, run at least five distinct real inputs through the live AI workflow, handle invalid inputs, verify data persistence and isolation, and record the production version and URL. | Pending |

## Submission and ownership

All submission items below remain pending. Pages 27–31 and 35 specify what the evaluator needs.

- **Repository and README** Put the live link, name and pitch first. Include screenshots, problem, audience, features, stack, diagram, AI pipeline, model and prompt locations, evaluation, local setup, team contributions and credits. Supply the GitHub URL and arrange instructor access if private.
- **Test access** Provide one working, limited evaluator account with sample data alongside fresh registration. Pages 28 and 35 request credentials in the README, while pages 19, 30 and 35 prohibit committed passwords. Document access instructions in the repository README and agree on private credential delivery with the instructor. Keep all credentials out of Git and history.
- **Final PDF** Cover introduction, background and gap, requirements and research, design, implementation, testing and evaluation, deployment, and conclusion with limitations and future work. Add references and appendices with sources, licences, test evidence, user notes and an AI-tool declaration.
- **Video and slides** Submit a 3–5 minute narrated recording on the live URL with a viewable link, plus slides as PDF or link. Show the user problem, signup, a real AI input, history, dashboard, one handled error, architecture, pipeline, results, limitations and future work. A script alone leaves the video outstanding.
- **Academic integrity and viva** Submit original work, credit significant sources, respect consent and licences, and declare each AI tool and its use. Every team member must be able to explain, modify and deploy the submitted code. Preserve the version on `main` at the deadline. Later fixes count only with explicit instructor permission.

**Schedule and marking** Pages 1, 29 and 30 leave exact dates and weights to the instructor. The suggested milestones are proposal approval in week 3, a live midterm demonstration in week 8 and final submission in week 15, followed by viva in week 16. The indicative 100 marks comprise problem 10, AI 20, full-stack functionality 20, deployment 10, UI/UX 10, code and Git 5, security 5, testing 5, documentation 5 and demo, presentation and viva 10.

## Current evidence

The tables above are the dated initial plan. Consult [the updated implementation matrix](REQUIREMENTS_TRACEABILITY.md), [service verification](testing_report.md) and [run records](../evaluation/test_results.json) for the latest evidence and failures.
