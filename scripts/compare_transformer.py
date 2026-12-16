"""Compare on the fixed V3 validation cohort only, once the Kaggle run completes."""
import json,sys,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[1])
run=json.loads((folder/'run.json').read_text())
result=json.loads((folder/'metrics.json').read_text())
cpu=json.loads((root/'ml/results/answer_grader/selection.json').read_text())
val=result['validation']
if val['rows']!=cpu['validation']['n'] or run['inputs']['grader_validation.jsonl']!=json.loads((root/'ml/kaggle/input_hashes.json').read_text())['grader_validation.jsonl']:
    raise ValueError("Validation cohort mismatch")
out={'split':'validation','n':val['rows'],'cpu_macro_f1':cpu['validation']['macro_f1'],
    'transformer_macro_f1':val['macro avg']['f1-score'],'selected_epoch':result['selected_epoch']}
path=root/'ml/results/answer_grader/transformer_comparison.json'
path.write_text(json.dumps(out,indent=2)+'\n')
print(out)
