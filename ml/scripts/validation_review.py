"""Compare grade decision boundaries on validation only. No test data access."""
from pathlib import Path
import sys,csv,json,hashlib
import numpy as np
from sklearn.metrics import f1_score,confusion_matrix
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root))
from inference.models import get_model,predict
from inference.evaluation import checks
out=root/'ml/results/answer_grader'
model=get_model('answer_grader')
path=Path(sys.argv[1])/'splits/grading/validation.csv'
base=json.loads((out/'selection.json').read_text())
assert hashlib.sha256(path.read_bytes()).hexdigest()==base['input_hashes']['validation']
with path.open(encoding='utf-8-sig',newline='') as f:rows=list(csv.DictReader(f))
fields=['question','reference_answer','student_answer']
inputs=[{k:r[k] for k in fields} for r in rows]
scores=predict(model,inputs)
y=np.array([int(r['label_id']) for r in rows])
review=[checks(*r.values()) for r in inputs]
def trial(weights):
 pred=(scores*weights).argmax(axis=1)
 for i,(label,_) in enumerate(review):
    if label is not None:pred[i]=label
 return dict(weights=weights,macro_f1=float(f1_score(y,pred,average='macro')),accuracy=float((y==pred).mean()),matrix=confusion_matrix(y,pred).tolist())
results=[trial([a,1,b]) for a in (1,.9,1.1,.8) for b in (1,.9,1.1,.8)]
best=max(results,key=lambda x:x['macro_f1'])
report={'split':'validation','n':len(rows),'baseline_f1':float(f1_score(y,scores.argmax(1),average='macro')),'review_flags':sum(bool(x[1]) for x in review),'best':best,'candidates':results}
print(best,report['baseline_f1'])
(out/'validation_review.json').write_text(json.dumps(report,indent=2)+'\n')
