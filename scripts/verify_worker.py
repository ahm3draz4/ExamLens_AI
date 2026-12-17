"""Run synthetic acceptance cases against the deployed grader. Uses INFERENCE_TOKEN."""
import json, datetime, pathlib, os, subprocess, tempfile
import httpx

url='https://examlens-ai-grader.vercel.app'
root=pathlib.Path(__file__).resolve().parents[1]
out=root/'evaluation'
samples={}
tests=[]
def case(id,name,path,status,body=None,upload=None,auth=True,check=lambda r:True):
    options={}
    if body is not None:options['json']=body
    if upload:options['files']={'file':upload}
    if auth:options['headers']={'Authorization':'Bearer '+os.environ['INFERENCE_TOKEN']}
    t=datetime.datetime.now(datetime.timezone.utc).isoformat()
    try:
        r=httpx.request('POST' if body is not None or upload else 'GET',url+path,timeout=90,**options)
        ok=r.status_code==status and check(r.json())
        result=str(r.status_code)
        if ok:samples[id]=dict(route=path,input=body if body is not None else upload[0] if upload else None,response=r.json())
    except Exception as exc:ok=False;result=type(exc).__name__
    tests.append(dict(id=id,feature=name,expected=str(status)+' and valid structure',actual=result,status='pass' if ok else 'fail',timestamp=t,environment=url,evidence='api_examples.json#'+id))
    print(id,name,result,ok,flush=True)
case("P30","Health","/health",200,auth=False,check=lambda r:r['status']=='ok')
case("W01","Authorization","/models",401,auth=False)
case("W02","Model versions","/models",200,check=lambda r:all(r[k] for k in ('topic_classifier','answer_grader','similarity','speech')))
case("W03","Blank input","/grade",422,{})
case("W04","Invalid PDF","/extract",422,upload=('bad.pdf',b'bad'))
case("W05","Page extraction","/extract",200,upload=('sample.pdf',(out/'sample.pdf').read_bytes()),check=lambda r:len(r['pages'])==1 and 'Q5.' in r['text'])
questions=['What four conditions must hold for deadlock in an operating system?','Which four conditions are necessary for deadlock in an operating system?','What is a stack?','Describe a TCP connection.','How do I compute the mean of five values?','123']
case("W06","Topic batch and abstention","/classify",200,{'questions':questions},check=lambda r:len(r['items'])==6 and r['items'][-1]['unsupported'])
case("W07","MiniLM paraphrase","/similarity",200,{'texts':questions},check=lambda r:r['model_version'].startswith('all-MiniLM') and any(p['i']==0 and p['j']==1 for p in r['pairs']))
for i,a in enumerate(['LIFO','FIFO','We pop the most recently pushed element.','It does not use last in first out.','The oldest item is always removed first.','A network is a collection of computers.']):
    body={'question':'In which order does a stack remove items?', 'reference':'It uses last in first out. The newest item is removed first.','answer':a}
    case('G0'+str(i+1),'Grade and review policy','/grade',200,body,check=lambda r:r['label']==('correct' if i in (0,2) else 'incorrect') and r['feedback'] and (r['review_required'] or i==5))
case("W08","Batch limit","/classify",422,{'questions':['x']*101})
case("W09","Invalid audio","/transcribe",422,upload=('bad.wav',b'no audio'))
with tempfile.TemporaryDirectory() as tmp:
    wave=pathlib.Path(tmp)/'voice.wav'
    subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i',"flite=text='The last item added to the stack is the first item removed.':voice=slt",str(wave)],check=True)
    case("W10","Whisper synthetic English","/transcribe",200,upload=('synthetic.wav',wave.read_bytes()),check=lambda r:bool(r['text']) and 'whisper' in r['model_version'])
for k,v in [('api_examples',samples),('worker_results',tests)]:
    (out/(k+'.json')).write_text(json.dumps(v,indent=2)+'\n')
