# Frozen grading evaluation • EL-1

On 16 December 2026, before any prompt tuning in this build, the project fixed 21 examples and expected labels in [held_out_v1.csv](held_out_v1.csv). They are references to real records in `ExamLens_Prepared_v2/splits/grading/test.csv`. Index 1 means the first CSV **record** after the header, even when a text field spans lines. The file contains no question or student answer text.

| File | SHA-256 |
|---|---|
| Grading test CSV, V2 | `3ebbae16db3ec7cd0afd48c2eb8481c19430d45a217d8fcab2fcf06d4bd2dc43` |
| Frozen manifest | `ed3cae333467bef1af6e8db582e72f5fa6a03625f117b8dc397cad2bac7e7761` |

## Scope and selection

The set measures **answer grading** on SemEval science questions. The labels are the dataset judgments. No instructor checked them independently. Results count within the larger standard test split. They cannot be added again, used as evidence of general CS-domain accuracy or substituted for real app users, the live five-input check or a whole-product test. Assess any generative features separately with a reviewed rubric before tuning.

Select seven Beetle and fourteen SciEntsBank examples, seven per class overall. Sort data-row numbers by the binary SHA-256 of UTF-8 `examlens-sem-1/{number}` in ascending order. Within each source, fill incorrect, partial and correct in order (2/2/3 and 5/5/4). Accept rows with nonempty question, primary reference and student answer. Exclude any group in training or validation or already selected. The result covers 21 distinct V2 groups. Before scoring with another data version, verify inclusion, group separation and row mapping. Report exclusions rather than choosing easier replacements.

## Protocol

1. Keep this set out of training, prompt design, threshold selection, calibration and model selection. Use validation data for those activities. Freeze the selected pipeline before running the final test.
2. Supply only question, label-independent reference answer(s) and response to the grader. Exclude grades, sources, IDs, group names and split fields. Use a local test runner and do not send these records to a third party.
3. Use the test predictions keyed by original one-based V2 row. Record predicted label, abstentions, errors, model version and date. Do not drop failures from the denominator. Compare expected versus actual for every case, report accuracy, confusion and error patterns. Any changes informed by these failures need new unseen data to support a fresh performance claim.

## Attribution

Adapted row selection and label mapping from **SemEval-2013 Task 7**, collected by Myroslava Dzikovska and Rodney Nielsen. See [Dzikovska et al. (2013)](https://aclanthology.org/S13-2045/), [Dzikovska, Nielsen & Leacock (2015)](https://doi.org/10.1007/s10579-015-9313-8) and [source repository](https://github.com/myrosia/semeval-2013-task7). The supplied licence is [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The same terms apply to this adapted selection. Retain attribution and indicate changes on redistribution.

## First CPU evaluation

[Results by case](results.md) use V3's byte-identical standard test split and the selected CPU grader. On 16 December 2026, three of seven partially correct answers received “incorrect”. One fully correct answer received “incorrect” and one incorrect answer received “correct”. Show the source and encourage human review. The full 1,882-case test is a broader measure. No re-tuning or subsequent improvement on this subset is claimed.

To reproduce with the existing private prediction export for this model, run `python docs/evaluation/score.py /path/to/grading_predictions.csv` at the repository root. The export comes from the grading trainer's `--predictions` option. Use only the corresponding model version's export. The script checks the manifest digest, recorded test digest, prediction labels, count and row keys.
