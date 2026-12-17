"""Validation-only MiniLM and multiple-reference ablation. Use an empty output directory."""
import sys
from pathlib import Path
import csv,json,hashlib,os
import numpy as np
from sklearn.metrics import f1_score,classification_report,confusion_matrix
from sklearn.ensemble import HistGradientBoostingClassifier
from threadpoolctl import threadpool_limits
import joblib
root=Path(__file__).resolve().parents[2]
sys.path[:0]=[str(root),str(root/'ml/scripts')]
from examlens_models import GradingFeatures
from inference.similarity import encoder,encode,SEMANTIC

def load(folder,split,hashes):
    assert split in ('train','validation')
    f=folder/(split+'.csv')
    assert hashlib.sha256(f.read_bytes()).hexdigest()==hashes[split]
    with f.open(encoding='utf-8-sig',newline='') as stream:rows=list(csv.DictReader(stream))
    return rows,np.array([int(r['label_id']) for r in rows])

def enriched(rows,features,vec):
    fields=('question','reference_answer','student_answer')
    X=features.transform([{k:r[k] for k in fields} for r in rows])
    scores=[]
    for r in rows:
        q,ref,a=[vec[r[k]] for k in fields]
        sims=[float(a@vec[t]) for t in json.loads(r['reference_answers_json'])]
        scores.append([q@ref,q@a,ref@a,max(sims),np.mean(sims),np.mean(np.abs(a-ref))])
    return np.column_stack((X,scores))

def main():
    folder=Path(sys.argv[1])/'splits/grading'
    dest=Path(sys.argv[2])
    dest.mkdir(exist_ok=False,parents=True)
    hashes=json.loads((root/'ml/results/answer_grader/selection.json').read_text())['input_hashes']
    train,y=load(folder,'train',hashes)
    val,truth=load(folder,'validation',hashes)
    keys=('question','reference_answer','student_answer')
    features=GradingFeatures().fit([{k:r[k] for k in keys} for r in train])
    texts=sorted({s for r in train+val for s in [*(r[k] for k in keys),*json.loads(r['reference_answers_json'])]},key=lambda s:(len(s),s))
    model=encoder()
    if model is None:raise RuntimeError("Verified MiniLM weights required")
    vec={}
    for j in range(0,len(texts),512):
        batch=texts[j:j+512]
        vec.update(zip(batch,encode(model,batch)))
        print('Encoded',len(vec),'of',len(texts),flush=True)
    X=enriched(train,features,vec)
    Xt=enriched(val,features,vec)
    learner=HistGradientBoostingClassifier(max_iter=100,learning_rate=.06,max_leaf_nodes=15,
        min_samples_leaf=30,l2_regularization=1.,random_state=2468,early_stopping=False,class_weight='balanced')
    learner.fit(X,y)
    guess=learner.predict(Xt)
    weight=dest/'semantic_candidate.joblib'
    joblib.dump((features,learner,SEMANTIC),weight,compress=3)
    ff,clf,version=joblib.load(weight)
    np.testing.assert_array_equal(guess,clf.predict(enriched(val,ff,vec)))
    result=dict(encoder=version,inputs={k:hashes[k] for k in ['train','validation']},rows=len(truth),
                macro_f1=f1_score(truth,guess,average='macro'),split='validation',
                confusion_matrix=confusion_matrix(truth,guess).tolist(),
                report=classification_report(truth,guess,output_dict=True),sha256=hashlib.sha256(weight.read_bytes()).hexdigest(),
                reload_verified=True,production=False)
    (dest/'metrics.json').write_text(json.dumps(result,indent=2)+'\n')
    print("Validation macro F1",result['macro_f1'])

if __name__=='__main__':
    os.umask(0o077)
    with threadpool_limits(2):main()
