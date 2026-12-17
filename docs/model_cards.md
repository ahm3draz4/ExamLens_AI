# Models and operating limits

## Topic classifier
The word and character TF-IDF multinomial Naive Bayes pipeline predicts one of eight broad GATE categories. The input is one segmented question. It returns the most probable class, alternatives and confidence. A confidence below 0.60 or text without alphabetic characters returns Unknown. This rule does not reliably detect every unsupported syllabus. Use manual correction for missing diagrams, missing options and topics outside the eight labels. Training used 1,630 V3 questions, validation 327 and the existing test 329. Macro F1 was 92.32% on validation and 89.15% on test. The 27-label corpus remains separate.

## Short-answer feedback
The class-balanced gradient boosting model uses TF-IDF, latent semantic and lexical features on the question, reference and student response. It outputs incorrect, partial or correct with a validation-fitted temperature. Training covered 7,659 V3 examples and validation 1,614. Validation macro F1 was 50.35%. Frozen test macro F1 was 45.97% across 1,882 cases and 54.95% on 4,228 unseen-domain answers. The external DigiKlausur set was excluded.

A second decision rule compares 16 class-weight combinations using only validation. Weighting the three class probabilities by 1, 1 and 0.9 for the decision yielded macro F1 of 50.47% and accuracy of 50.99%, versus 51.36% accuracy for the original. The small gain is exploratory and may not generalize. No new test score is claimed. Exact reference matches and a narrow stack/queue ordering check are separately identified, carry no probability and require review. Cues for conflicting polarity, numbers, brief answers and possible paraphrases prompt a manual comparison. Only non-flagged attempts influence weakness estimates. User ratings are recorded and never treated as labels automatically.

This model frequently misjudges valid explanations. Do not use it for formal grading. Validate language, domain shift, teacher agreement, factual contradictions and multiple valid references before expansion. See the private experiment record in PROJECT_STATE.md. Production grading uses the frozen CPU predictor with reference checks.

## Model artifacts
The two local model directories include a joblib predictor and SHA-256 sidecar. Only load trusted, verified exports. Aggregate measurements, calibration, per-class results, source slices and confusion plots are under ml/results. See the [source and licence report](../datasets/audit/licence_report.md) for restrictions. Keep the model bundle private. Pretrained MiniLM and Whisper are separate optional downloads with pinned revisions and hashes. The lexical fallback measures text overlap only.

## Grading review regression
The original synthetic probe G05 received a correct class despite a contrast hint for an explicitly reversed stack order. The second reference policy recognizes simple reversed order statements, negated order definitions and constrained positive equivalents. Each override requires review and clears the probability. Compound and ambiguous statements are left to the model and reviewer. The 1,614-row validation macro F1 stayed 50.47%. The behavior probes are development checks, separate from the held-out cohorts.
