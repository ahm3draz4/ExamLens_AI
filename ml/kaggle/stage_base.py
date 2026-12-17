"""Prepare a pinned Apache-2.0 base-model directory for a private Kaggle dataset."""
import logging, os, sys, json, hashlib
from pathlib import Path
import requests
from private_run import WORK, BASE, require

def stage():
    from kaggle import api
    owner=api.get_config_value("username")
    repo="distilbert/distilbert-base-uncased"
    revision="12040accade4e8a0f71eabdb258fecc2e7e948be"
    folder=WORK/"base"
    folder.mkdir(exist_ok=True,parents=True)
    names={"config.json","tokenizer.json","tokenizer_config.json","vocab.txt","model.safetensors","LICENSE","README.md"}
    require(not any(k.ref==f"{owner}/{BASE}" for k in api.dataset_list(mine=True,search="ExamLens DistilBERT Base")),"base dataset already exists")
    info=requests.get(f"https://huggingface.co/api/models/{repo}/revision/{revision}?blobs=true",timeout=40).json()
    require(info["sha"]==revision,"revision changed")
    for file in info["siblings"]:
        name=file["rfilename"]
        if name not in names:continue
        raw=requests.get(f"https://huggingface.co/{repo}/resolve/{revision}/{name}",timeout=300).content
        require((hashlib.sha256(raw).hexdigest()==file["lfs"]["sha256"] if file.get("lfs") else
                 hashlib.sha1(f"blob {len(raw)}\0".encode()+raw).hexdigest()==file["blobId"]),"base digest mismatch")
        (folder/name).write_bytes(raw)
    meta=dict(id=f"{owner}/{BASE}",title="ExamLens DistilBERT Base",description=f"Unmodified {repo} at {revision}. Apache 2.0, see LICENSE.",licenses=[{"name":"apache-2.0"}])
    (folder/"dataset-metadata.json").write_text(json.dumps(meta))
    require({p.name for p in folder.iterdir()}==names|{"dataset-metadata.json"},"unexpected base input")
    if sys.argv[1:]==["--upload"]:
        result=api.dataset_create_new(str(folder),public=False,quiet=True,convert_to_csv=False)
        require(not result.error,"private upload rejected")

if __name__=="__main__":
    os.umask(0o077)
    logging.disable(logging.CRITICAL)
    try:stage()
    except Exception as exc:
        print("Base preparation stopped",type(exc).__name__)
        sys.exit(1)
