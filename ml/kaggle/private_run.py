"""Stage, submit once, monitor or download the private ExamLens Kaggle experiment.

Run after sourcing /workspace/.examlens/activate-examlens. The CLI never prints
provider exception messages, signed URLs, user names or credential values.
"""
import argparse
import contextlib
import csv
import hashlib
import json
import logging
import os
from pathlib import Path
import re
import sys
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT.parent / "scratch/kaggle-validation"
DATA = WORK / "dataset"
JOB = WORK / "notebook"
INPUTS = ROOT.parent / "ExamLens_AI_inputs/ExamLens_Prepared_v3"
NAME = "examlens-v3-grading"
TITLE = "ExamLens V3 Grading"
JOB_NAME = "examlens-distilbert-v3"
JOB_TITLE = "ExamLens DistilBERT V3"
NOTEBOOK = "04_train_answer_grader.ipynb"
COUNTS = {"train": 7659, "validation": 1614}
LIMIT = 7200
BASE = "examlens-distilbert-base"


def require(ok, message):
    if not ok:
        raise RuntimeError("guard " + message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def stage(owner):
    DATA.mkdir(exist_ok=True)
    expected = json.loads((ROOT / "datasets/audit/dataset_manifest.json").read_text())
    members = {}
    contact = re.compile(r"(?i)\b(?:[\w.+-]+@[\w.-]+\.\w+|my name is |student id\s*[:=]|"
                         r"(?:tel|phone|mobile)\s*[:=]?\s*\+?\d{3})")
    secrets = [os.environ.get(k, "") for k in
               ("Kaggle", "Huggingface", "mongodb", "vercel", "CLOUDINARY_API_SECRET")]
    for split, count in COUNTS.items():
        path = INPUTS / "splits/grading" / (split + ".csv")
        require(sha(path.read_bytes()) == expected["grading/" + split]["sha256"], "unexpected dataset hash")
        reduced = []
        with path.open(encoding="utf-8-sig", newline="") as inp:
            for row in csv.DictReader(inp):
                require(row["source"] in ("beetle", "sciEntsBank", "SAF"), "unexpected source")
                refs = json.loads(row["reference_answers_json"])
                sample = dict(q=row["question"], a=row["student_answer"], refs=refs, y=int(row["label_id"]))
                require(all(s.strip() and not contact.search(s) for s in [sample["q"], sample["a"], *refs]),
                        "contact or empty field detected")
                reduced.append(json.dumps(sample, ensure_ascii=False))
        require(len(reduced) == count, "unexpected split size")
        members[f"grader_{split}.jsonl"] = ("\n".join(reduced) + "\n").encode()
    for name in ("semeval_LICENSE", "semeval_README.md", "SAF_attribution.md"):
        members[name + ".txt"] = (INPUTS / "licenses" / name).read_bytes()
    info = ("Private academic grading experiment. SemEval 2013 Task 7 via "
            "https://github.com/myrosia/semeval-2013-task7 and its derivatives remain CC BY-SA 3.0. "
            "SAF English via ASAG2024 remains CC BY 4.0. See included citations and licence notices. "
            "ExamLens changes include whitespace normalization, removal of invalid and overlapping records, "
            "three-class label mapping, grouping by question families and removal of identifiers. "
            "No external DigiKlausur responses are included.")
    members["NOTICE.txt"] = info.encode()
    members["grader_manifest.json"] = json.dumps({k: sha(v) for k, v in members.items()}, sort_keys=True).encode()
    with ZipFile(DATA / "examlens_grading_v3.zip", "w", compression=ZIP_DEFLATED) as z:
        for filename, body in members.items():
            require(not any(v and v.encode() in body for v in secrets), "credential detected")
            z.writestr(filename, body)
    meta = dict(id=f"{owner}/{NAME}", title=TITLE, description=info, licenses=[{"name": "other"}])
    (DATA / "dataset-metadata.json").write_text(json.dumps(meta))
    require({p.name for p in DATA.iterdir()} == {"dataset-metadata.json", "examlens_grading_v3.zip"},
            "unexpected upload file")


def verify_dataset(api, owner, name=NAME):
    from kagglesdk.datasets.types.dataset_api_service import ApiGetDatasetRequest
    req = ApiGetDatasetRequest()
    req.owner_slug, req.dataset_slug = owner, name
    with api.build_kaggle_client() as client:
        dataset = client.datasets.dataset_api_client.get_dataset(req)
    require(dataset.is_private and dataset.current_version_number == 1, "unexpected access or version")
    return api.dataset_status(f"{owner}/{name}")


def run(action):
    from kaggle import api
    owner = api.get_config_value("username")
    require(owner, "Kaggle account not identified")
    target = f"{owner}/{JOB_NAME}"
    if action in ("upload", "submit", "quota"):
        q = api.quota_view().gpu_quota
        remaining = (q.total_time_allowed - q.time_used - q.time_reserved).total_seconds()
        require(remaining >= LIMIT and not q.is_pay_to_scale_enabled, "free GPU unavailable")
        if action == "quota":
            return f"Free GPU seconds available {int(remaining)}"
    if action in ("stage", "upload"):
        stage(owner)
        if action == "stage":
            return "Field reduction and staging checks passed"
        require(not any(row.ref == f"{owner}/{NAME}" for row in api.dataset_list(mine=True,search=NAME)), "dataset already exists")
        result = api.dataset_create_new(str(DATA), public=False, quiet=True, convert_to_csv=False)
        require(not result.error, "Kaggle dataset creation rejected")
        return "Private dataset creation accepted"
    if action == "data":
        return "Private dataset v1 " + verify_dataset(api, owner)
    if action == "submit":
        require(not (WORK/"submission.lock").exists(),"existing lock, inspect status before resubmitting")
        require(verify_dataset(api, owner) == "ready", "private dataset must be ready")
        require(verify_dataset(api, owner, BASE) == "ready", "offline base must be ready")
        existing = api.kernels_list(mine=True, search=JOB_TITLE)
        require(not any(k and k.ref == target for k in existing or []), "kernel already exists")
        JOB.mkdir(exist_ok=True)
        code = (ROOT / "ml/notebooks" / NOTEBOOK).read_text()
        json.loads(code)
        (JOB / NOTEBOOK).write_text(code)
        meta = dict(id=target, title=JOB_TITLE, code_file=NOTEBOOK, language="python",
                    kernel_type="notebook", is_private=True, enable_gpu=True, enable_internet=False,
                    machine_shape="NvidiaTeslaT4", dataset_sources=[f"{owner}/{NAME}", f"{owner}/{BASE}"])
        (JOB / "kernel-metadata.json").write_text(json.dumps(meta))
        with (WORK / "submission.lock").open("x") as lock:
            lock.write(sha(code.encode()))
        result = api.kernels_push(str(JOB), timeout=str(LIMIT), acc="NvidiaTeslaT4")
        require(not result.error and not result.invalid_dataset_sources, "submission rejected")
        receipt = {"job": JOB_NAME, "version": result.version_number, "id": result.kernel_id}
        (WORK / "receipt.json").write_text(json.dumps(receipt))
        return json.dumps(receipt)
    if action == "status":
        return api.kernels_status(target).status.name
    if action == "download":
        require(api.kernels_status(target).status.name == "COMPLETE", "job not complete")
        folder = WORK / "outputs"
        folder.mkdir(exist_ok=True)
        files, page = api.kernels_output(target, str(folder), quiet=True, page_size=100)
        require(not page, "additional output pages")
        return f"Downloaded {len(files)} files"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices="quota stage upload data submit status download".split())
    args = parser.parse_args()
    os.umask(0o077)
    WORK.mkdir(parents=True, exist_ok=True)
    logging.disable(logging.CRITICAL)
    try:
        with open(os.devnull, "w") as silence, contextlib.redirect_stderr(silence), contextlib.redirect_stdout(silence):
            result = run(args.action)
    except Exception as exc:
        if isinstance(exc, RuntimeError) and str(exc).startswith("guard "):
            print(str(exc))
        else:
            status = getattr(getattr(exc, "response", None), "status_code", None)
            tags = [k for k in ("403", "proxy", "www.googleapis.com", "storage.googleapis.com", "api.kaggle.com",
                                "permission", "phone verification", "timeout", "license")
                    if k in str(exc).lower()]
            print("Failure", type(exc).__name__, status, tags)
        return 1
    print(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
