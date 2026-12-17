# Scope and unresolved checks

See [deployment status](deployment_status.json) before relying on authentication. Local tests demonstrate real processing with development storage. They do not establish cloud database access. Standalone Cloudinary tests do not establish student isolation in production.

The topic model has eight broad labels. Diagram-heavy questions, other subjects and corrupted text may receive spurious high confidence. Production supports text PDFs and pasted input. English OCR needs local Tesseract. Semantic matching is bounded to 100 questions. English speech recognition can mishear technical vocabulary. The user must check the transcript.

Partial credit is difficult. Of 540 partial answers, the CPU grader misclassified 322. The production policy adds warning and equivalence checks, with no new independent test result for those adjustments. The UI accepts one checked reference per question. The experimental notebook accepts multiple references. There is no generative answer key. Ratings are evidence for review, never automatic training labels.

Each account has one active session and a bounded workspace. There is no password recovery or automatic cross-provider rollback after every possible partial failure. The server checks student access. An administrator sees aggregates and maintains shared questions. Authentication, real user studies, accessibility auditing and free-tier capacity require ongoing monitoring. Simulated microphones and mobile widths cannot establish physical device behavior.
