"""Read the original ExamLens V2 snapshot, validate it and print a Markdown summary."""

import argparse
import csv
from collections import Counter, defaultdict
import hashlib
from itertools import combinations
import json
from pathlib import Path
import re
import unicodedata


SPLITS = ("train", "validation", "test", "test_unseen_domains", "external_test")
CORPORA = {
    "classification": ("question_classification", 8, (1641, 329, 329)),
    "fine_topics": ("fine_topic_classification", 27, (2213, 442, 443)),
    "grading": ("answer_grading", 3, (7774, 1614, 1882, 4228, 607)),
}
LABELS = {"incorrect": "0", "partial": "1", "correct": "2"}
ASAG = {"SciEntsBank": 10804, "Beetle": 3941, "SAF": 2463, "DigiKlausur": 646,
        "Mohler": 630, "Stita": 333, "CU-NLP": 171}


def check(ok, description):
    if not ok:
        raise ValueError(description)


def read_csv(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream)
        check(reader.fieldnames and len(reader.fieldnames) == len(set(reader.fieldnames)),
              f"Invalid header in {path.name}")
        rows = list(reader)
        check(all(None not in row and None not in row.values() for row in rows),
              f"Inconsistent row width in {path.name}")
        return rows


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def norm(value):
    return " ".join(unicodedata.normalize("NFC", value).casefold().split())


def contents(rows):
    """Compare all fields, independent of row order and preserving duplicates."""
    return Counter(tuple(sorted(row.items())) for row in rows)


def cross_groups(rows, key):
    groups = defaultdict(list)
    for row in rows:
        k = key(row)
        if k:
            groups[k].append(row)
    return [g for g in groups.values() if len({r["split"] for r in g}) > 1]


def check_corpus(root, folder, stem, classes, sizes):
    rows = read_csv(root / "processed" / (stem + ".csv"))
    grading = folder == "grading"
    target = "label" if grading else "topic"
    expected = dict(zip(SPLITS, sizes))
    required = ["question", "source", "question_id", "group_id", "split", target]
    if grading:
        required.extend(("reference_answer", "reference_answers_json", "student_answer", "label_id"))
    check(all(r[k].strip() for r in rows for k in required), f"Blank required field in {stem}")
    check(Counter(r["split"] for r in rows) == expected, f"Counts changed in {stem}")
    check(len({r[target] for r in rows}) == classes, f"Class count changed in {stem}")
    directory = root / "splits" / folder
    check({p.stem for p in directory.glob("*.csv")} == expected.keys(), f"Split files changed in {stem}")
    combined = []
    for split, count in expected.items():
        part = read_csv(directory / (split + ".csv"))
        check(len(part) == count and all(r["split"] == split for r in part), f"Wrong split in {folder}/{split}")
        combined.extend(part)
    check(contents(rows) == contents(combined), f"Split reassembly failed for {stem}")
    for field in ("question_id", "group_id", "question"):
        check(not cross_groups(rows, lambda r: norm(r[field])), f"{field} crosses splits in {stem}")
    inputs = [(norm(r["question"]), norm(r.get("student_answer", "")),
               norm(r.get("reference_answers_json", ""))) for r in rows]
    check(len(inputs) == len(set(inputs)), f"Duplicate normalized input in {stem}")
    return rows


def check_sources(raw, v2, grades):
    manifest = json.loads((v2 / "audit/source_hashes.json").read_text(encoding="utf-8"))
    check(len({item["path"] for item in manifest}) == len(manifest) == 9, "Unexpected source list")
    for item in manifest:
        path = (raw / item["path"]).resolve()
        check(raw.resolve() in path.parents, "Invalid manifest path")
        check(path.stat().st_size == item["bytes"] and digest(path) == item["sha256"],
              f"Raw file changed for {path.name}")
    pq = "combined_asag2024.parquet"
    check(digest(v2 / "deferred" / pq) == digest(raw / "grading/asag2024" / pq), "Parquet copies differ")
    csv_path = v2 / "deferred/asag2024_inspection.csv"
    update = json.loads((v2 / "audit/asag2024_update.json").read_text(encoding="utf-8"))
    check(digest(csv_path) == update["sha256"], "ASAG CSV hash differs")
    check(Counter(r["data_source"] for r in read_csv(csv_path)) == ASAG, "ASAG sources changed")
    saf = read_csv(v2 / "processed/saf_grading_addition.csv")
    check(len(saf) == 2421 and contents(saf) == contents(r for r in grades if r["source"] == "SAF"),
          "SAF subset mismatch")
    for row in saf:
        score = float(row["source_normalized_grade"])
        label = "incorrect" if score == 0 else "correct" if score == 1 else "partial"
        check(0 <= score <= 1 and label == row["label"], "Invalid SAF label")
    check(all((r["source"] == "DigiKlausur") == (r["split"] == "external_test") for r in grades),
          "External holdout mixed with another source or split")


def screen_questions(rows):
    tests = {
        "spacing": lambda s: re.sub(r"\s+", "", s),
        "nonword": lambda s: re.sub(r"\W+", "", s),
        "tokens": lambda s: tuple(re.findall(r"\b\w\w+\b", s)),
    }
    candidates = defaultdict(list)
    for name, key in tests.items():
        for group in cross_groups(rows, lambda r: key(norm(r["question"]))):
            for left, right in combinations(group, 2):
                if left["split"] != right["split"]:
                    pair = tuple(sorted((int(r["source_row"]), r["split"]) for r in (left, right)))
                    candidates[pair].append(name)
    return candidates


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("extracted", type=Path, help="Directory containing both supplied dataset folders")
    base = parser.parse_args().extracted
    v2 = base / "ExamLens_Prepared_v2"
    corpora = {k: check_corpus(v2, k, *v) for k, v in CORPORA.items()}
    grades = corpora["grading"]
    check_sources(base / "ExamLens_Datasets/raw", v2, grades)
    check(all(LABELS[r["label"]] == r["label_id"] for r in grades), "Label ID mismatch")
    counts = Counter(r["label"] for r in grades)
    check(counts == {"incorrect": 4933, "partial": 4446, "correct": 6726}, "Grade counts changed")
    references = []
    multiple = 0
    for row in grades:
        refs = json.loads(row["reference_answers_json"])
        check(isinstance(refs, list) and refs and all(isinstance(s, str) and s.strip() for s in refs)
              and row["reference_answer"] in refs, "Invalid reference list")
        multiple += len(refs) > 1
        references.extend({"reference": norm(s), "split": row["split"]} for s in set(refs))
    shared = cross_groups(references, lambda r: r["reference"])
    candidates = screen_questions(corpora["classification"])

    print("# ExamLens V2 dataset check\n")
    print("The supplied V2 counts match the prompt. The three corpora contain "
          f"**{sum(map(len, corpora.values())):,} rows** across all partitions, "
          "including held-out examples. Review the cross-split matches below before fitting a model.\n")
    print("| Corpus | Labels | Train | Validation | Test | Unseen domains | External | Total |")
    print("|---|---:|---:|---:|---:|---:|---:|---:|")
    for name, rows in corpora.items():
        totals = Counter(r["split"] for r in rows)
        labels = {r.get("label", r.get("topic")) for r in rows}
        cells = [f"{totals[k]:,}" if k in totals else "—" for k in SPLITS]
        print(f"| {name} | {len(labels)} | " + " | ".join(cells) + f" | {len(rows):,} |")
    print("\nEach processed corpus reassembled exactly from its split files. Within each corpus, "
          "question IDs, group IDs and questions normalized for NFC, case and whitespace stayed in "
          "one split each. Required fields were populated. No duplicate normalized question inputs "
          "were found when including the response and full reference list for grading.\n")
    print("## Labels and provenance\n")
    for name, field in (("classification", "topic"), ("grading", "source")):
        dist = Counter(r[field] for r in corpora[name])
        heading = "Broad labels" if name == "classification" else "Grading sources"
        print(f"- **{heading}** · " + ", ".join(f"{k} ({n:,})" for k, n in sorted(dist.items())) + ".")
    print("- **Grading labels** · " + ", ".join(f"{v} = {k} ({counts[k]:,})" for k, v in LABELS.items()) + ".")
    print("- **ASAG inspection CSV** · 18,988 rows across " +
          ", ".join(f"{k} ({v:,})" for k, v in ASAG.items()) + ".")
    print("- **SAF** · All 2,421 retained responses are already in the grading corpus. "
          "Do not append them again. The project maps intermediate scores to partial credit.")
    print("- **Provenance** · All nine recorded raw sizes and SHA-256 hashes match the supplied manifest. "
          "The two Parquet copies match byte for byte. The inspection CSV matches its recorded digest. "
          "This script does not compare CSV values with Parquet values.")
    print("- **Versions** · Use `audit/asag2024_update.json` for V2. "
          "`audit/verification.json` and `audit/report.json` describe V1.")
    print("\n## Items to review before training\n")
    print(f"{len(candidates)} GATE source-row pairs matched across splits under one or more screens. "
          "All screens ignore case. **spacing** removes whitespace, **nonword** removes all non-word "
          "characters, and **tokens** compares ordered word tokens of length two or more. "
          "Operators and single-letter variables can change meaning. Review candidate pairs in context. "
          "Keep confirmed families together in a new version and preserve V2.\n")
    print("| Source row and split | Source row and split | Matched by |")
    print("|---|---|---|")
    for ((a, sa), (b, sb)), screens in sorted(candidates.items()):
        print(f"| {a} ({sa}) | {b} ({sb}) | {', '.join(screens)} |")
    print(f"\n{multiple:,} grading rows include multiple references. "
          f"The check found {len(shared)} shared reference {'text' if len(shared) == 1 else 'texts'} across splits. "
          "Shared references warrant review even if the questions differ.")
    for group in shared:
        print("\n- Shared reference counts by split · " +
              ", ".join(f"{k} ({v})" for k, v in sorted(Counter(r["split"] for r in group).items())) + ".")
    print("\nThe external split contains all and only DigiKlausur responses. Respect its holdout role. "
          "These checks do not certify rights, semantic independence or reference quality. "
          "Review the underlying GATE and DigiKlausur permissions. The supplied SemEval licence "
          "is CC BY-SA 3.0 and the SAF attribution cites CC BY 4.0. "
          "Prepare the guide’s separate 20–50 real evaluation inputs before prompt tuning (p. 24).")
    print("\n## Reproduce\n")
    print("From the project root, run the following with Python 3.10 or later. "
          "A failed integrity check exits with an error. The candidate table is a review list.\n")
    print("```sh\npython scripts/check_prepared.py /workspace/ExamLens_AI_inputs/extracted\n```")


if __name__ == "__main__":
    main()
