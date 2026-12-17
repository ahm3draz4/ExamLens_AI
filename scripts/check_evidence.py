"""Validate relative documentation links, evidence joins and metric totals."""
from pathlib import Path
import json, re
from urllib.parse import unquote
root=Path(__file__).resolve().parents[1]
e=root/"evaluation"
files=[root/"README.md",*e.glob("*.md"),*root.glob("docs/*.md")]
links=0
for doc in files:
    for link in re.findall(r'\]\(([^)\s]+)\)',doc.read_text()):
        if link.startswith(("https://","http://","#","mailto:")):continue
        path=(doc.parent/unquote(link.split("#")[0])).resolve()
        if not path.is_relative_to(root) or not path.exists():raise ValueError(f"Broken link in {doc.name}: {link}")
        links+=1
for f in e.rglob("*.json"):
    json.loads(f.read_text())
runs=json.loads((e/"test_results.json").read_text())
for env,rows in runs.items():
    if not isinstance(rows,list):continue
    assert len(set(r["id"] for r in rows))==len(rows)
    assert all(r["timestamp"] for r in rows if r["status"]!="blocked")
    print(env,len(rows),"cases",sum(r["status"]=="pass" for r in rows),"passed")
for requirement in json.loads((e/"requirements.json").read_text()):
    for k in ("source","evidence"):assert (root/requirement[k]).is_file(),requirement[k]
m=json.loads((e/"model_metrics.json").read_text())
for name in ("answer_grader","topic_classifier"):
    for split in ("validation","test","test_unseen_domains"):
        if split not in m[name]:continue
        matrix=m[name][split]["confusion_matrix"]
        assert sum(map(sum,matrix))==m[name]["splits"][split]["rows"]
print("Verified",links,"relative links and all referenced source/evidence paths")
