"""Recompute saved validation logits with NumPy, scipy, tokenizers and safetensors."""
from pathlib import Path
import hashlib, json, sys, zipfile
import numpy as np
from scipy.special import softmax, erf
from tokenizers import Tokenizer
from safetensors.numpy import load_file


def forward(w, ids):
    def linear(x,key):
        return x @ w[key+".weight"].T + w[key+".bias"]
    def norm(x,key):
        x = x-x.mean(-1,keepdims=True)
        return (x/np.sqrt((x*x).mean(-1,keepdims=True)+1e-12))*w[key+".weight"]+w[key+".bias"]
    n=len(ids)
    prefix="distilbert.embeddings."
    x=norm(w[prefix+"word_embeddings.weight"][ids]+w[prefix+"position_embeddings.weight"][:n],prefix+"LayerNorm")
    for i in range(6):
        layer=f"distilbert.transformer.layer.{i}."
        def heads(name):
            return linear(x,layer+"attention."+name+"_lin").reshape(n,12,64).transpose(1,0,2)
        q,k,v=map(heads,"qkv")
        scores=softmax((q/8) @ k.transpose(0,2,1),axis=-1)
        a=(scores@v).transpose(1,0,2).reshape(n,-1)
        x=norm(x+linear(a,layer+"attention.out_lin"),layer+"sa_layer_norm")
        z=linear(x,layer+"ffn.lin1")
        z=.5*z*(1+erf(z/np.float32(2**.5)))
        x=norm(x+linear(z,layer+"ffn.lin2"),layer+"output_layer_norm")
    return linear(np.maximum(linear(x[0],"pre_classifier"),0),"classifier")


def main(folder, staged):
    root=folder/"grader_v3"
    cfg=json.loads((root/"config.json").read_text())
    assert (cfg["model_type"],cfg["activation"],cfg["n_layers"],cfg["n_heads"],cfg["dim"])==("distilbert","gelu",6,12,768)
    run=json.loads((folder/"run.json").read_text())
    tokenizer=Tokenizer.from_file(str(root/"tokenizer.json"))
    tokenizer.no_padding()
    tokenizer.no_truncation()
    weights=load_file(root/"model.safetensors")
    with zipfile.ZipFile(staged) as z:
        data=z.read("grader_validation.jsonl")
    assert hashlib.sha256(data).hexdigest()==run["inputs"]["grader_validation.jsonl"]
    def encode(row):
        fields=[row["q"]," | ".join(row["refs"]),row["a"]]
        parts=[tokenizer.encode(x,add_special_tokens=False).ids for x in fields]
        lengths=list(map(len,parts))
        while sum(lengths)>run["max_tokens"]-4:
            lengths[lengths.index(max(lengths))]-=1
        ids=[tokenizer.token_to_id("[CLS]")]
        for v,n in zip(parts,lengths):
            ids.extend(v[:n//2]+v[-(n-n//2):] if len(v)>n else v)
            ids.append(tokenizer.token_to_id("[SEP]"))
        return ids
    saved=np.load(folder/"best_validation.npy",allow_pickle=False)
    rows=[json.loads(x) for x in data.splitlines()[:8]]
    actual=np.stack([forward(weights,encode(row)) for row in rows])
    np.testing.assert_allclose(actual,saved[:len(rows)],atol=0.001,rtol=0.001)
    probe=dict(q="What is a stack?",refs=["A last-in, first-out data structure."],
               a="The most recently inserted item is popped first.")
    prediction=forward(weights,encode(probe))
    info=json.loads((root/"inference.json").read_text())
    results=dict(validation_probes=len(rows),max_logit_difference=float(np.abs(actual-saved[:len(rows)]).max()),
                 sha256=hashlib.sha256((root/"model.safetensors").read_bytes()).hexdigest(),
                 sample_label=info["labels"][prediction.argmax()],sample_probability=float(softmax(prediction/info["temperature"]).max()))
    (folder/"reload.json").write_text(json.dumps(results,indent=2)+"\n")
    print("Independent reload",results)

if __name__=="__main__":
    main(Path(sys.argv[1]),Path(sys.argv[2]))
