# ExamLens V2 dataset check

The supplied V2 counts match the prompt. The three corpora contain **21,502 rows** across all partitions, including held-out examples. Review the cross-split matches below before fitting a model.

| Corpus | Labels | Train | Validation | Test | Unseen domains | External | Total |
|---|---:|---:|---:|---:|---:|---:|---:|
| classification | 8 | 1,641 | 329 | 329 | — | — | 2,299 |
| fine_topics | 27 | 2,213 | 442 | 443 | — | — | 3,098 |
| grading | 3 | 7,774 | 1,614 | 1,882 | 4,228 | 607 | 16,105 |

Each processed corpus reassembled exactly from its split files. Within each corpus, question IDs, group IDs and questions normalized for NFC, case and whitespace stayed in one split each. Required fields were populated. No duplicate normalized question inputs were found when including the response and full reference list for grading.

## Labels and provenance

- **Broad labels** · Computer Networks (292), Computer Organization and Architecture (254), Digital Logic (292), General Aptitude (292), Mathematics (299), Operating System (283), Programming and Data Structure (292), Theory of Computation (295).
- **Grading sources** · DigiKlausur (607), SAF (2,421), beetle (3,462), sciEntsBank (9,615).
- **Grading labels** · 0 = incorrect (4,933), 1 = partial (4,446), 2 = correct (6,726).
- **ASAG inspection CSV** · 18,988 rows across SciEntsBank (10,804), Beetle (3,941), SAF (2,463), DigiKlausur (646), Mohler (630), Stita (333), CU-NLP (171).
- **SAF** · All 2,421 retained responses are already in the grading corpus. Do not append them again. The project maps intermediate scores to partial credit.
- **Provenance** · All nine recorded raw sizes and SHA-256 hashes match the supplied manifest. The two Parquet copies match byte for byte. The inspection CSV matches its recorded digest. This script does not compare CSV values with Parquet values.
- **Versions** · Use `audit/asag2024_update.json` for V2. `audit/verification.json` and `audit/report.json` describe V1.

## Items to review before training

14 GATE source-row pairs matched across splits under one or more screens. All screens ignore case. **spacing** removes whitespace, **nonword** removes all non-word characters, and **tokens** compares ordered word tokens of length two or more. Operators and single-letter variables can change meaning. Review candidate pairs in context. Keep confirmed families together in a new version and preserve V2.

| Source row and split | Source row and split | Matched by |
|---|---|---|
| 42 (validation) | 286 (test) | nonword |
| 321 (train) | 538 (test) | nonword, tokens |
| 642 (test) | 839 (train) | tokens |
| 647 (test) | 665 (train) | tokens |
| 971 (test) | 1135 (train) | nonword, tokens |
| 1354 (train) | 1358 (test) | tokens |
| 1354 (train) | 1499 (test) | nonword, tokens |
| 1736 (test) | 1740 (train) | spacing, nonword, tokens |
| 2115 (train) | 2198 (validation) | nonword |
| 2118 (validation) | 2211 (train) | nonword, tokens |
| 2134 (train) | 2252 (validation) | nonword, tokens |
| 2141 (train) | 2242 (validation) | tokens |
| 2154 (train) | 2253 (test) | nonword, tokens |
| 2186 (test) | 2232 (validation) | nonword |

887 grading rows include multiple references. The check found 1 shared reference text across splits. Shared references warrant review even if the questions differ.

- Shared reference counts by split · test (136), train (115).

The external split contains all and only DigiKlausur responses. Respect its holdout role. These checks do not certify rights, semantic independence or reference quality. Review the underlying GATE and DigiKlausur permissions. The supplied SemEval licence is CC BY-SA 3.0 and the SAF attribution cites CC BY 4.0. Prepare the guide’s separate 20–50 real evaluation inputs before prompt tuning (p. 24).

## Reproduce

From the project root, run the following with Python 3.10 or later. A failed integrity check exits with an error. The candidate table is a review list.

```sh
python scripts/check_prepared.py /workspace/ExamLens_AI_inputs/extracted
```
