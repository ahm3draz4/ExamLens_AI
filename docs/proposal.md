# ExamLens AI
> An undergraduate revising for a computer science viva can turn previous papers into a practice session that prioritizes repeated topics and revisits weak answers.

**Academic title** AI-Powered Past-Paper Analysis and Adaptive Viva Preparation System

**Student names and IDs** Pending. Enter only in the private submission copy. Instructor approval has yet to be documented.

## Problem and audience
A student can count repeated words in papers and still miss questions about the same concept phrased differently. Even after finding a pattern, the student has to decide which answer to practise and whether the explanation is complete.

Our working persona is Noor, 20, an English-medium CS undergraduate alternating between a phone on campus and a laptop at home. Noor wants to rehearse a technical explanation aloud, find omissions and return to the exact source page. This is a design hypothesis awaiting interviews.

## Evidence to collect
Keep a seven-day problem diary and interview at least five students. Record preparation frequency, minutes spent sorting papers, recent examples and consented quotes. No participant findings are claimed. If students rarely revisit papers, reconsider the use case before seeking approval.

## Alternatives and the gap
| Alternative | Friction to investigate |
|---|---|
| Manual review | Recounting topics across papers and maintaining a separate record of weak answers takes effort. |
| Single ChatGPT exchange | A one-off reply lacks a maintained, course-specific history of attempts and topic counts. |
| Flashcard deck | Someone must write the cards and relate them back to paper pages and repeated topics. |

---
# One route from paper to practice
> A student should be able to trace a recommendation back to their own paper, correct extraction errors and choose what to practise next.

## Six steps to a useful result
1. Sign in, select a subject and upload an authorized past paper.
2. Compare extracted questions with the pages. Edit broken text and flag missing diagrams.
3. Review topic counts, similar questions and unsupported topics. Select a revision priority.
4. Choose a source-linked question with an appropriate reference. Type an answer or record and correct its transcript.
5. Compare the result with the reference. Flag a poor assessment or request another attempt. Skip automated grading where evidence is insufficient.
6. Reopen the saved session, inspect the next recommended topic and decide what to revise.

## Proposed scope for approval
| Priority | Proposed commitment |
|---|---|
| Must | Protected accounts, subject CRUD, private papers, correction, topic analysis, typed practice, reference-based feedback, history, dashboard and preferences. |
| Should | Spoken viva with transcription review and read-aloud support, semantic repeat detection, adaptive follow-ups and scanned-paper OCR. |
| Could | Optional exports and further syllabus mappings if evidence, access and schedule permit. |
| Won’t | Predict exams, award formal grades, proctor students, profile emotions or train a speech model. |

**Acceptance rule** Treat Must and Should as live commitments. Confirm the scope with the instructor and distinguish future ideas from promised features. Removing a Must after approval needs written permission.

---
# How a response becomes feedback
> Two proposed learned components handle different decisions. The classifier identifies a topic. The grader estimates whether an answer agrees with a verified reference.

## AI components and their checks
| Component | Inputs, output and safeguard |
|---|---|
| Topic model | Compare word and character TF-IDF classifiers on question text. Return a supported topic, alternatives and model version. Allow unknowns and corrections. |
| Answer grader | Compare lexical baselines with a compact transformer using question, reference and response. Return incorrect, partial, correct or review required. Confidence cannot be interpreted as a mark. |
| Supporting tools | Parse PDF text, use OCR for scans, compare embeddings for repeats, and let students edit Whisper transcripts. Preserve the original page location. |
| Revision priority | Combine normalized frequency, weakness, syllabus weight and recency. Redistribute missing weights and show reasons. These are design choices, subject to review. |

## Validation and measurement
The server validates the input, prepares context, invokes a model, checks its output, saves a versioned result and presents the next action. Unreadable documents or uncertain answers must trigger correction or review.

Choose models on validation data. Report held-out accuracy, macro F1, class confusion, latency and failures by domain. A frozen set of 21 real SemEval grading records gives a readable case-by-case check within the test split. It cannot establish university CS accuracy by itself.

## Target depth
Aim for Level 4 by measuring custom models and reviewing user corrections for systematic failures. Recheck proposed label changes with a human reviewer. Never train directly from an unverified disagreement or tune on the final test cases.

---
# Architecture and privacy
> Keep identity, ownership checks, quotas, database access and AI decisions in the Node.js backend.

## Proposed deployment
```text
Browser -> Next.js on Vercel -> Node.js route handlers
                                  |-> MongoDB Atlas
                                  |-> Cloudinary
                                  |-> Python model API
```

## Path A implementation
React and Next.js serve the interface. A Node.js session cookie identifies the user. Bcrypt protects passwords. Zod checks requests and structured model responses. Mongoose accesses Atlas. The Python service loads versioned models. Kaggle supplies training compute and Hugging Face stores permitted artifacts. Neither is a running notebook dependency.

## Data and licences
Store account and subject details for access control, private file handles for source review, and dated results and feedback for practice history. Limit access to the owner. Avoid retaining audio and provide deletion. Do not publish private papers or use them as training data.

Respect SemEval CC BY-SA 3.0 and SAF English CC BY 4.0 attribution and redistribution terms. Check GATE, course-query and other source rights separately. Reserve DigiKlausur for external evaluation subject to its applicable terms. Exclude unresolved sources from training.

## Three risks and fallbacks
| Risk | Response |
|---|---|
| Misleading grade | Abstain on weak references. Offer self-review and compare against held-out mistakes. |
| Cloud access fails | Test locally with isolated storage. Resolve Atlas and private upload access before live acceptance. |
| Free inference limits | Rate-limit, bound inputs and benchmark smaller models. Report unavailable features without claiming success. |

---
# Evidence and semester plan
> Provisional Idea Quality Test score of 12/16. The evidence for real users, frequency and feasibility needs strengthening before submission.

## Idea Quality Test
| Criterion | Score | Reason |
|---|---|---|
| 1. Real user | 1 | A specific group is identified. Interviews are pending. |
| 2. Frequent pain | 1 | Weekly burden needs measurement. |
| 3. Essential AI | 2 | Removing models removes automatic tagging and answer analysis. |
| 4. Multiple steps | 2 | Extract, classify, evaluate and check outputs. |
| 5. Memory | 2 | Saved attempts inform later revision. |
| 6. Action | 2 | Correct an answer and retry a selected topic. |
| 7. Feasible | 1 | Free hosting and production services need proof. |
| 8. Different | 1 | The proposed gap needs competitor and student checks. |

**Scoring rule** Use 0, 1 or 2 per criterion. Submission requires at least 12/16 and no zero on 1, 3 or 7. Re-score from evidence and record instructor approval.

## Illustrative schedule
| Weeks | Work and evidence |
|---|---|
| 1–3 | 1 diary, 2 interviews and pitch, 3 proposal and approval. |
| 4–7 | 4 design, 5 live login, 6 subjects and papers, 7 ownership and CRUD checks. |
| 8–11 | 8 live midterm, 9 AI validation, 10 viva and follow-ups, 11 dashboard and polish. |
| 12–13 | 12 test with five real users and evaluate AI, 13 fix issues and review security, access and speed. |
| 14–16 | 14 report, README, video and slides, 15 live checks and submission, 16 viva. Keep live until results. |

**Basis** Course guide pp. 7, 12–18, 21–25, 28–35. Exact dates and final weights follow instructor announcements.
