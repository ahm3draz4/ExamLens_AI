"""Join frozen row references to matching --predictions file, printing only labels."""
from pathlib import Path
import csv
import hashlib
import json
import sys

folder = Path(__file__).resolve().parent
manifest = folder / 'held_out_v1.csv'
if hashlib.sha256(manifest.read_bytes()).hexdigest() != 'ed3cae333467bef1af6e8db582e72f5fa6a03625f117b8dc397cad2bac7e7761':
    raise ValueError("Expected frozen EL-1 manifest")
metrics = json.loads((folder.parents[1] / 'ml/results/answer_grader/metrics.json').read_text())
if metrics['input_hashes']['test'] != '3ebbae16db3ec7cd0afd48c2eb8481c19430d45a217d8fcab2fcf06d4bd2dc43':
    raise ValueError("Test split changed. Check mapping before scoring.")
with Path(sys.argv[1]).open(newline='') as handle:
    rows = list(csv.DictReader(handle))
pred = {int(r['test_row']): int(r['predicted_id']) for r in rows}
if len(rows) != 1882 or set(pred) != set(range(1,1883)) or not set(pred.values()) <= {0,1,2}:
    raise ValueError("Expected one prediction per held-out record in original row order.")
with manifest.open(newline='') as handle:
    cases = list(csv.DictReader(handle))
confusion = [[0] * 3 for _ in range(3)]
labels = metrics['grade_names']
table = []
for c in cases:
    e = int(c['expected_id'])
    p = pred[int(c['test_row'])]
    confusion[e][p] += 1
    table.append(f"| {c['case_id']} | {c['source']} | {labels[e]} | {labels[p]} | {'Pass' if e == p else 'Fail'} |")
hits = sum(confusion[i][i] for i in range(3))
print("# Frozen grading results\n")
print(f"Model `{metrics['version']}` matched **{hits}/{len(cases)}** expected labels ({hits/len(cases):.1%}). ")
print("These are raw classifier decisions before uncertainty handling on a balanced subset of the standard test split. [Protocol and attribution](README.md)\n")
print("| Expected / predicted | Incorrect | Partial | Correct |\n|---|---:|---:|---:|")
for title,row in zip(labels,confusion):
    print('|',title,'|',' | '.join(map(str,row)), '|')
print("\n| Case | Source | Expected | Predicted | Result |\n|---|---|---|---|---|")
print(*table,sep='\n')
