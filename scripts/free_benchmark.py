"""Opt-in synthetic checks. No uploaded material. Run from the repository root."""
import datetime, json, os, re, time
from pathlib import Path
import requests

source = "A stack removes the last item pushed. A queue removes the first item added."
prompt = f"""Return only one JSON object with these fields. Use concise English.
reason: From an empty queue enqueue A then B. Remove one. From an empty stack push A then B. Pop one. Explain both removals using FIFO and LIFO.
removed: array of the two letters in the order queue then stack.
speed: numerical average speed in m/s, 150 m in 12 seconds.
work: one line showing the calculation and units.
question: one short exam question asking which structure uses LIFO.
answer: one-word answer to the question.
verdict: choose correct or incorrect for the student statement "a queue removes the newest item first".
feedback: correct the student's misconception with an explanation and a concrete example.
quote: copy the exact sentence about a queue from this evidence: {source}"""
def grade(d):
    reason=str(d.get("reason","")).lower()
    feedback=str(d.get("feedback","")).lower()
    work=str(d.get("work",""))
    return dict(reasoning=d.get("removed")==["A","B"] and "fifo" in reason and "lifo" in reason and "explain both" not in reason,
                math=str(d.get("speed"))=="12.5" and bool(re.search(r"150\s*(?:m)?\s*[/÷]\s*12\b",work)) and "m/s" in work,
                generation="?" in str(d.get("question")) and "lifo" in str(d.get("question")).lower() and str(d.get("answer")).lower().strip(". ")=="stack",
                feedback=str(d.get("verdict")).lower()=="incorrect" and any(w in feedback for w in ("oldest","first","fifo")) and len(feedback)>55 and d.get("quote")==source.split(". ")[1])
def run(model,router):
    key=os.getenv("OPENROUTER_API_KEY") if router else (os.getenv("Groq_Api_key") or os.getenv("Grok_API_KEY") or os.getenv("GROQ_API_KEY"))
    assert key and (router or (key.startswith("gsk_") and os.getenv("GROQ_FREE_CONFIRMED")=="true"))
    base="https://openrouter.ai/api/v1" if router else "https://api.groq.com/openai/v1"
    headers={"Authorization":"Bearer "+key}
    body=dict(model=model,temperature=0,messages=[dict(role="user",content=prompt)],response_format={"type":"json_object"})
    if router:
        assert model.endswith(":free")
        items=requests.get(base+"/models",timeout=12).json()["data"]
        info=next(m for m in items if m["id"]==model)
        assert all(float(info["pricing"][k])==0 for k in ("prompt","completion"))
        assert all(float(cost)==0 for cost in info["pricing"].values())
        body.update(max_tokens=1000,provider=dict(allow_fallbacks=False,max_price=dict(prompt=0,completion=0,request=0),data_collection="deny"))
    else:
        assert model in ("openai/gpt-oss-120b","openai/gpt-oss-20b","qwen/qwen3.8-27b")
        body.update(max_completion_tokens=1300)
        if model.startswith("openai/"):body.update(reasoning_effort="low",include_reasoning=False)
    start=time.monotonic()
    r=requests.post(base+"/chat/completions",json=body,headers=headers,timeout=30,allow_redirects=False)
    report=dict(provider="OpenRouter" if router else "Groq",model=model,status=r.status_code,ms=round(1000*(time.monotonic()-start)),utc=datetime.datetime.now(datetime.timezone.utc).isoformat())
    if r.ok:
        data=r.json()
        report.update(tokens=data["usage"]["total_tokens"])
        try:
            answers=json.loads(data["choices"][0]["message"]["content"])
            report.update(checks=grade(answers),synthetic=answers)
        except (KeyError,ValueError,TypeError,AttributeError):
            report.update(checks={})
    else:
        report["error"]=r.json().get("error",{}).get("code","unavailable")
    print({k:v for k,v in report.items() if k!="synthetic"},flush=True)
    return report
if __name__=="__main__":
    import sys
    path=Path("evaluation/free_benchmark.json")
    results=json.loads(path.read_text()) if path.exists() else []
    for m in sys.argv[1:]:
        results.append(run(m,m.endswith(":free")))
        path.write_text(json.dumps(results,indent=2)+"\n")
