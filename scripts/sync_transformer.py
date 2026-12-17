"""Sync an explicit allow-list of a verified Kaggle run to a private HF model."""
import os,logging,sys,hashlib
from pathlib import Path
from sync_models import HfApi,CommitOperationAdd,match,root

def main(folder):
    api=HfApi(token=os.environ['Huggingface'])
    name=api.whoami()['name']+'/examlens-ai-distilbert-v3'
    allow=['run.json','metrics.json','history.json','history.png','validation_confusion.png','NOTICE.txt','semeval_LICENSE.txt','semeval_README.md.txt','SAF_attribution.md.txt']
    assets={k:folder/k for k in allow}
    for f in (folder/'grader_v3').iterdir():
        if f.name in ['tokenizer.json','tokenizer_config.json','model.safetensors','config.json','README.md','vocab.txt','inference.json','special_tokens_map.json','added_tokens.json']:
            assets[f.name]=f
    assets['training.ipynb']=root/'ml/notebooks/04_train_answer_grader.ipynb'
    assets['model.sha256']=root/'ml/results/distilbert/model.sha256'
    assert all(v.is_file() for v in assets.values())
    assert hashlib.sha256(assets['model.safetensors'].read_bytes()).hexdigest()==assets['model.sha256'].read_text().strip()
    api.create_repo(repo_id=name,private=True,exist_ok=True)
    info=api.model_info(name,files_metadata=True)
    assert info.private
    def pending(info):
        tree={f.rfilename:f for f in info.siblings}
        return [k for k,v in assets.items() if not match(v,tree.get(k))]
    todo=pending(info)
    if todo:
        api.create_commit(repo_id=name,operations=[CommitOperationAdd(path_in_repo=k,path_or_fileobj=assets[k]) for k in todo],commit_message='Preserve validation-selected private DistilBERT weights and evidence',parent_commit=info.sha)
    remaining=pending(api.model_info(name,files_metadata=True))
    print(len(assets)-len(remaining),'of',len(assets),'transformer files verified')
    assert not remaining

if __name__=='__main__':
    try:main(Path(sys.argv[1]))
    except Exception as exc:
        print(type(exc).__name__,getattr(getattr(exc,'response',None),'status_code',None))
        sys.exit(1)
