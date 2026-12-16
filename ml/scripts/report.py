"""Render evidence from saved metrics without starting a new run or reading held-out rows."""
import argparse
import csv
import json
import os
from pathlib import Path

ML = Path(__file__).resolve().parents[1]
os.environ.setdefault("MPLCONFIGDIR", str(ML / ".cache" / "mpl"))
os.environ.setdefault("MPLBACKEND", "Agg")

import matplotlib.pyplot as plt
import matplotlib.ticker as mtick
from matplotlib.colors import LinearSegmentedColormap
import numpy as np

INK = "#122943"
TEAL = "#006F69"
BLUE = "#4C78A8"
GRAY = "#52677E"
COLOR = LinearSegmentedColormap.from_list("sea", ["#f4f8f9", "#bae3d9", "#18877e", "#093b43"])
ABBR = {
    "Programming and Data Structure":"Programming & DS",
    "Theory of Computation":"Theory",
    "Computer Organization and Architecture":"Architecture",
    "General Aptitude":"Aptitude",
    "Operating System":"Operating systems",
    "Computer Networks":"Networks",
}

plt.rcParams.update({"font.family":"DejaVu Sans", "text.color":INK, "axes.labelcolor":GRAY,
                     "xtick.color":INK, "ytick.color":INK,"font.size":10,
                     "axes.spines.top":False,"axes.spines.right":False,"axes.spines.left":False,
                     "axes.spines.bottom":False})


def comparison(path,s):
    data = sorted(s["validation_candidates"], key=lambda m: m["macro_f1"])
    fig,ax = plt.subplots(figsize=(10, max(4.6,len(data)*0.32+2.0)),layout="constrained")
    bars = ax.barh([d["model"] for d in data], [d["macro_f1"] for d in data],
                   color=[TEAL if d["model"] == s["chosen"] else "#a5bfd5" for d in data])
    ax.bar_label(bars, labels=[f'{d["macro_f1"]:.1%}' for d in data], padding=5,
                 fontsize=9, color=INK)
    ax.xaxis.set_major_formatter(mtick.PercentFormatter(1))
    ax.tick_params(length=0,pad=8)
    ax.grid(axis="x",color="#e5edf2",zorder=0)
    ax.set_axisbelow(True)
    ax.set_xlim(0,1.03)
    task = "Answer grading" if s["task"]=="answer_grader" else "Topic classification"
    ax.set_title(f"{task}   /   Validation macro F1",loc="left",size=16,weight="bold",pad=16)
    ax.set_xlabel("Teal marks the selected model. No final test results entered this comparison.",labelpad=14)
    fig.savefig(path / "model_selection.png",dpi=160,bbox_inches="tight")
    plt.close(fig)


def matrix(path,s,split):
    data = s[split]
    totals = np.array(data["confusion_matrix"])
    labels = [ABBR.get(k,k) for k in s.get("grade_names",s["classes"])]
    n = len(labels)
    fraction = totals / totals.sum(axis=1,keepdims=True).clip(min=1)
    fig,ax = plt.subplots(figsize=(8.5,7.8) if n>4 else (6.4,5.4),layout="constrained")
    ax.imshow(fraction,cmap=COLOR,vmin=0,vmax=1)
    ax.set_yticks(range(n),labels)
    ax.set_xticks(range(n),labels,rotation=35 if n>4 else 0,ha="right" if n>4 else "center")
    ax.tick_params(length=0,pad=8)
    ax.set_xlabel("Predicted class",labelpad=12)
    ax.set_ylabel("Reference class",labelpad=12)
    title = "Unseen domains" if split=="test_unseen_domains" else (
        "Unseen questions" if n==3 else "Topic classifier")
    ax.set_title(f'{title}   /   {data["n"]:,} test cases',loc="left",size=15,weight="bold",pad=20)
    for i in range(n):
        for j in range(n):
            ax.text(j,i,f"{totals[i,j]:,}\n{fraction[i,j]:.0%}",ha="center",va="center",
                    color="white" if fraction[i,j]>0.52 else INK,fontsize=10 if n>4 else 12)
    fig.savefig(path / f"confusion_{split}.png",dpi=160,bbox_inches="tight")
    plt.close(fig)


def table(path, s):
    with (path / "comparison.csv").open("w",newline="") as f:
        writer = csv.DictWriter(f,fieldnames=s["validation_candidates"][0].keys())
        writer.writeheader()
        writer.writerows(s["validation_candidates"])
    with (path / "per_class.csv").open("w",newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["split","class","precision","recall","f1","support"])
        for split in s["splits"]:
            if split == "train":
                continue
            for label,x in s[split]["per_class"].items():
                writer.writerow([split,label,x["precision"],x["recall"],x["f1-score"],int(x["support"])])


def generate(task):
    path = ML / "results" / task
    s = json.loads((path/"metrics.json").read_text())
    comparison(path,s)
    matrix(path,s,"test")
    if "test_unseen_domains" in s:
        matrix(path,s,"test_unseen_domains")
    table(path,s)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--task", choices=["topic_classifier","answer_grader"])
    args = parser.parse_args()
    for task in [args.task] if args.task else ["topic_classifier","answer_grader"]:
        generate(task)
