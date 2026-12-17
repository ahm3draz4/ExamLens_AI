# ExamLens AI design document

These are intended behaviors and acceptance criteria. Verify them against the actual build before marking them complete. See the [academic criteria](PROJECT_REQUIREMENTS.md).

## User stories and observable outcomes

| ID | As a student I want to… | Verify |
|---|---|---|
| S1 | Return to my private workspace | Register, refresh, log out, sign back in. Block every protected call while signed out. A second account cannot open or change any saved record of the first. |
| S2 | Organize a subject | Create, view, rename and delete a subject. Reject empty names. Verify consequences for its papers, files and attempts. |
| S3 | Import a past paper | Submit a valid, permitted PDF or numbered text. Check size, type and content before use. Show errors for invalid files and flag pages that failed extraction. |
| S4 | Correct a question | Reopen its source page, fix the prompt, revise the topic and attach a checked reference. Verify saved changes and repeat links. |
| S5 | Choose a revision priority | Compare displayed counts with the saved questions. Check ties, unknown topics, exact repeats and unavailable semantic inference. |
| S6 | Practise a written answer | Require a reference. Save one versioned assessment per submitted attempt, with reasons, confidence and a review flag where needed. Avoid treating confidence as a score. |
| S7 | Practise speaking | Enable read-aloud, grant or deny microphone access, confirm the transcript before grading. Keep typing available if speech fails. |
| S8 | Choose a follow-up | Return a related eligible question and exclude recent attempts. Display a helpful message if the pool is exhausted. |
| S9 | Challenge a result and inspect progress | Save a rating, find the attempt by search and compare history and dashboard after login. Check pagination beyond 25 records. |
| S10 | Change preferences | Edit display name and read-aloud preference. Reopen the account and confirm both values persist. |

For S1–S10 check keyboard access, focus after navigation, loading, empty, success and failure states. Capture results in a table with test ID, story, steps, expected outcome, actual outcome, status and evidence link.

## Mobile wireframes

Each outline represents a narrow screen or a state of a shared page, starting at 360 px. Place the most important action after the information it uses. On wider screens, pair the paper with the editor and the recommendation with its supporting evidence. Keep persistent navigation outside form controls.

```text
01  Landing             02  Register            03  Sign in
┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
│ ExamLens AI        │  │ Create account     │  │ Welcome back       │
│ Paper → practice   │  │ Name • Email       │  │ Email • Password   │
│ [Get started]      │  │ Password           │  │ [Sign in]          │
│ Sign in            │  │ [Create]           │  │ Create account     │
└────────────────────┘  └────────────────────┘  └────────────────────┘
04  Dashboard           05  Subjects            06  Papers
┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
│ Revision overview  │  │ [+ New subject]    │  │ Subject ▾          │
│ Topic counts       │  │ Name • Syllabus    │  │ PDF or text        │
│ Weak topics        │  │ [Edit] [Delete]    │  │ [Analyze]          │
│ [Practise]         │  │ [Open]             │  │ Saved papers       │
└────────────────────┘  └────────────────────┘  └────────────────────┘
07  Paper analysis      08  Topic detail        09  Question bank
┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
│ Paper • Page       │  │ Name • Frequency   │  │ Subject ▾ Topic ▾  │
│ Question text      │  │ Revision priority  │  │ Question • Source  │
│ Topic • Reference  │  │ Similar questions  │  │ Reference status   │
│ [Save edits]       │  │ [Practise]         │  │ [Select]           │
└────────────────────┘  └────────────────────┘  └────────────────────┘
10  Written answer      11  Viva               12  Results
┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐
│ Question           │  │ [Read question]    │  │ Review status      │
│ Type an answer     │  │ [Record] [Stop]    │  │ Reference • Advice │
│                    │  │ Edit transcript    │  │ [Rate feedback]    │
│ [Check answer]     │  │ [Check] [Type]     │  │ [Next question]    │
└────────────────────┘  └────────────────────┘  └────────────────────┘
13  History             14  Settings
┌────────────────────┐  ┌────────────────────┐
│ Search             │  │ Display name       │
│ Date • Topic       │  │ Read aloud [ ]     │
│ Saved attempt      │  │ [Save changes]     │
│ [Prev] [Next]      │  │ Sign out           │
└────────────────────┘  └────────────────────┘
```

## Architecture and data flow

```mermaid
flowchart LR
  A[React interface] -->|HTTPS cookie| N[Next.js Node routes on Vercel]
  N -->|Account and quota| D[(MongoDB Atlas)]
  N -->|Private file| S[Cloudinary]
  N -->|Authenticated HTTPS| I[Python inference API]
  I --> C[Topic classifier and grader]
  I --> P[PDF parser and OCR]
  I --> W[Speech and similarity]
  H[Permitted versioned artifacts] -.-> C
```

A click submits data to the Node backend. Validate session, owner, limits and request fields. Prepare question text or a document for inference. Validate responses against the expected schema before saving. Show an actionable result and accept feedback. Keep provider access server-side. Separate model training from production serving. Use SQLite only in explicitly selected local development.

## Logical schema

| Record | Key fields and relationships |
|---|---|
| Account | Unique normalized email, password hash, session digest and expiry, name, speech preference, revision. Parent of the bounded subject, paper, question and attempt arrays. |
| Subject | ID, name, optional syllabus topics. Parent of papers in this account. |
| Paper | ID, subject ID, title, creation date, file presence and incomplete pages. Owner-scoped server retrieves the private file. |
| Question | ID, subject and paper IDs, page, text, topic, reference, similar question IDs, confidence and model version. A separate curated bank supports fallback practice. |
| Attempt | ID, question ID, question/reference snapshot, answer, mode, grade, review flag, confidence, model version, feedback, rating and time. |
| Usage | Bucket key, count and expiry. Atomic increments protect concurrent limits. An expiry index retires old entries. |

The initial database design embeds a bounded workspace per account. A revision check on writes protects against silent replacement of concurrent work. Enforce the 2 MiB workspace limit and handle conflicts explicitly. Revisit separate indexed collections if history grows.

## HTTP surface

All paths below have the `/api` prefix. Require a session and check private record ownership for every operation except registration and login.

| Method | Path | Purpose |
|---|---|---|
| POST | /auth/register, /auth/login | Public account creation and sign-in, both rate-limited |
| POST | /auth/logout | Revoke session |
| GET, PATCH | /profile | Read and update preferences |
| GET, POST | /subjects | List or create |
| GET, PATCH, DELETE | /subjects/[id] | View, edit or remove |
| GET, POST | /papers | List or submit PDF or numbered text |
| GET, PATCH, DELETE | /papers/[id] | Inspect, rename or remove |
| GET | /papers/[id]/file | Download owned PDF |
| GET | /questions | Browse questions |
| PATCH | /questions/[id] | Correct prompt, reference or topic |
| POST | /analyze | Recompute topics and repeats |
| POST | /viva/start, /viva/next | Select a practice question |
| POST | /transcribe, /grade | Convert audio to editable text or assess an answer |
| GET | /history, /stats | Retrieve attempts or dashboard inputs |
| POST | /feedback | Rate an owned assessment |

## Administration and data separation

A server-only ADMIN_ACCOUNT_ID refers to an existing account ID. A signed-in request must match that ID for /admin and every /api/admin operation. GET returns projected usage totals, counts of review flags and ratings, model versions and shared additions. POST creates an original shared question, PATCH /api/admin/{id} edits it and DELETE /api/admin/{id} removes it. A published item has a topic, question, verified reference and source. Only the published array is projected into student practice. The dashboard exposes no user roster, passwords or private files. The mobile layout stacks the summary, service status and editor.
