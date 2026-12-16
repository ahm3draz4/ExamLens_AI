"""Reproduce ExamLens V3 from the immutable local V2 export. Requires pyarrow."""
import csv, json, math, hashlib, sys, shutil
from pathlib import Path
from collections import Counter
import pyarrow.parquet as pq

def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def rows(p):
    with p.open(encoding="utf-8-sig",newline="") as f:
        return list(csv.DictReader(f))

def write_csv(path, data):
    path.parent.mkdir(exist_ok=True, parents=True)
    with path.open('w',encoding='utf-8',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=data[0].keys())
        writer.writeheader()
        writer.writerows(data)

def equivalent(a,b):
    if b is None or (isinstance(b,float) and math.isnan(b)):
        return a==""
    if isinstance(b,float):
        return bool(a) and math.isclose(float(a),b,rel_tol=1e-10,abs_tol=1e-12)
    return a==b

def main(root):
    base=root/'extracted/ExamLens_Prepared_v2'
    out=root/'ExamLens_Prepared_v3'
    audit=Path(__file__).resolve().parents[1]/'datasets/audit'
    audit.mkdir(parents=True,exist_ok=True)
    original=pq.read_table(base/'deferred/combined_asag2024.parquet').to_pylist()
    converted=rows(base/'deferred/asag2024_inspection.csv')
    if not (len(original)==len(converted)==18988 and len(converted[0])==7):
        raise ValueError('Unexpected ASAG schema or size')
    for i,(a,b) in enumerate(zip(converted,original)):
        for field,val in a.items():
            if not equivalent(val,b[field]):
                raise ValueError(f'ASAG mismatch at row {i}, column {field}')
    # Each candidate belongs to the lower priority partition (test > validation > train).
    # Keep test membership fixed, including variants within it. Treat related templates
    # conservatively even when an operator/operand differs. Keep the original V2 untouched.
    lower={42,321,839,665,1135,1354,1740,2115,2211,2134,2141,2154,2232}
    excluded=[]
    classes=[]
    manifest={}
    totals={}
    groups={}
    for path in sorted((base/'splits').glob('*/*.csv')):
        task=path.parent.name
        split=path.stem
        key=f'{task}/{split}'
        data=rows(path)
        keep=[]
        for i,r in enumerate(data,1):
            reason=None
            if split=='external_test':
                reason='DigiKlausur response reuse scope unresolved'
            elif task=='classification' and int(r['source_row']) in lower:
                if split=='test': raise ValueError('Would change test')
                reason='cross-split question or template candidate'
            elif task=='grading' and split=='train' and r['group_id']=='f69693da2c8639c588c8':
                reason='reference set shared with Beetle test group'
            if reason:
                excluded.append(dict(task=task,split=split,source_row_in_split=i,reason=reason))
                continue
            keep.append(r)
            if groups.setdefault((task,r['group_id']),split)!=split:
                raise ValueError('Cross-split group')
        totals[key]=len(keep)
        if not keep: continue
        dst=out/'splits'/task/path.name
        if len(data)==len(keep):
            dst.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(path,dst)
        else:
            write_csv(dst,keep)
        manifest[key]=dict(sha256=digest(dst),v2_sha256=digest(path),rows=len(keep))
        for label,n in sorted(Counter(x.get('topic',x.get('label')) for x in keep).items()):
            classes.append(dict(corpus=task,split=split,label=label,count=n))
    if len(excluded)!=735 or sum(totals.values())!=20767:
        raise ValueError('Unexpected exclusion total')
    shutil.copytree(base/'licenses',out/'licenses',dirs_exist_ok=True)
    write_csv(audit/'excluded_records.csv',excluded)
    write_csv(audit/'class_distribution.csv',classes)
    reports={'dataset_manifest':manifest,'dataset_report':dict(version='v3',counts=totals,parquet_rows_compared=len(original),compared_columns=list(converted[0]),v2_total=21502,excluded=len(excluded),v3_total=sum(totals.values())),'leakage_report':dict(cross_split_group_ids=0,gate_quarantined_source_rows=sorted(lower),grading_shared_reference_quarantined_train_rows=115,semantic_independence_certified=False)}
    for name,report in reports.items():
        (audit/(name+'.json')).write_text(json.dumps(report,indent=2)+'\n')
    print(totals)
if __name__=='__main__':
    main(Path(sys.argv[1]))
