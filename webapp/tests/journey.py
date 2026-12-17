"""Exercise actual ExamLens UI and APIs with synthetic data. No credential logging.
Run at repository root with an admin login supplied by the operator in the process
environment. Set LIVE_EXAMLENS=1 to opt into production registrations.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from datetime import datetime,timezone
import os, secrets, json, sys, tempfile, subprocess, collections

live=os.getenv("LIVE_EXAMLENS")=="1"
url="https://examlens-ai.vercel.app" if live else "http://127.0.0.1:"+str(int(os.environ.get('TEST_PORT','3160')))
env="production" if live else "local"
dest=Path("evaluation/screenshots")/env
dest.mkdir(exist_ok=True,parents=True)
log=[]
def note(i,feature,expected,actual,ok=True):
 row=dict(id=i,feature=feature,expected=expected,actual=actual,status="pass" if ok else "fail",
          timestamp=datetime.now(timezone.utc).isoformat(),environment=url)
 log.append(row)
 (dest.parent.parent/(env+"_journey.json")).write_text(json.dumps(log,indent=2)+"\n")
 print(i,feature,row['status'],flush=True)
 if not ok:raise AssertionError(i)
def run(pw,tmp):
 wav=Path(tmp)/"test.wav"
 subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i',"flite=text='The last item added to the stack is the first item removed.':voice=slt",'-ar','48000','-ac','1',str(wav)],check=True)
 b=pw.chromium.launch(proxy={'server':os.environ['HTTPS_PROXY']} if live and os.getenv('HTTPS_PROXY') else None,executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--use-file-for-fake-audio-capture='+str(wav)])
 p=b.new_page(viewport={'width':1400,'height':920})
 p.set_default_timeout(60000)
 errs=[]
 p.on('pageerror',lambda e:errs.append(type(e).__name__))
 def go(path):return p.goto(url+path,wait_until="domcontentloaded")
 def click(s):p.get_by_role("button",name=s,exact=True).first.click()
 def see(s):p.get_by_text(s,exact=False).first.wait_for()
 def snap(name):
  p.evaluate('document.fonts.ready')
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  p.screenshot(path=str(dest/(name+'.png')),animations='disabled')
 def request(route,method="GET",data=None,**opts):
  return p.request.fetch(url+'/api/'+route,method=method,data=data,**opts)
 def signin(data):
  go('/login')
  for k in ['email','password']:p.fill('[name='+k+']',data[k])
  with p.expect_response('**/api/auth/login') as r:click('Log in')
  return r.value
 def leave():
  click('Log out')
  p.wait_for_url(url+'/login')
  assert request('profile').status==401
 def register(acc):
  go('/register')
  for k in ('name','email','password'):p.fill('[name='+k+']',acc[k])
  with p.expect_response('**/api/auth/register') as r:click('Create account')
  return r.value.status
 account=lambda:dict(name='Study Demo',email=secrets.token_hex(12)+'@example.test',password=secrets.token_urlsafe(22))
 student=account()
 assert go('/').ok
 see("Turn past papers");snap("home")
 note('P01','Landing','Public homepage','Rendered desktop homepage')
 p.set_viewport_size({'width':360,'height':800});snap('mobile')
 note('P27','Mobile','No horizontal overflow','360 px homepage fits')
 p.set_viewport_size({'width':1400,'height':920})
 assert go('/how-it-works').ok
 see('Check the source')
 note('P31','Guide','Public explanation','All steps available')
 status=register(student)
 if status!=201:
  see('unavailable');p.fill('[name=email]','');p.fill('[name=password]','');snap('storage-unavailable')
  note('P26','Failure handling','Safe message','Unavailable message on failed registration')
 note('P02','Registration','HTTP 201',str(status),status==201)
 see('Hello, Study')
 leave()
 note('P29','Logout','Session invalidated','Profile returned 401')
 r=signin({**student,'password':secrets.token_urlsafe(16)})
 note('P05','Invalid login','401',str(r.status),r.status==401)
 r=signin(student)
 see('Hello, Study')
 note('P03','Student login','Student role','Logged in',r.ok and request('profile').json()['user']['role']=='student')
 assert request('profile','PATCH',{'role':'admin'}).json()['user']['role']=='student'
 assert all(request('admin',m,{} if m!='GET' else None).status==403 for m in ('GET','POST','PATCH','DELETE'))
 go('/admin');p.wait_for_url(url+'/dashboard')
 note('P06','Admin isolation','403 and redirect','Four methods denied, role unchanged and page redirected')
 go('/subjects')
 subject='CS practice'
 p.fill('[name=name]',subject)
 click('Add subject');see('Subject added.')
 sid=request('subjects').json()['subjects'][0]['id']
 note('P07','Create subject','Subject persisted','Read after create')
 assert request('subjects/'+sid,'PATCH',{'name':'Computer science'}).json()['subject']['name']=='Computer science'
 note('P08','Edit subject','Updated name','Computer science')
 assert request('subjects','POST',{'name':' '}).status==400
 note('P25','Empty input','400','Whitespace rejected')
 bad=request('papers','POST',multipart={'subjectId':sid,'title':'Test','file':{'name':'bad.pdf','mimeType':'application/pdf','buffer':b'file'}})
 note('P24','Invalid file','415',str(bad.status),bad.status==415)
 damaged=request('papers','POST',multipart={'subjectId':sid,'title':'Damaged','file':{'name':'bad.pdf','mimeType':'application/pdf','buffer':b'%PDF-invalid'}})
 note('P26','Worker rejection','422 without stack trace',str(damaged.status),damaged.status==422 and 'stack' not in damaged.text())
 go('/papers');p.fill('[name=title]','Revision worksheet')
 sample=Path('evaluation/sample.pdf')
 p.set_input_files('[type=file]',sample)
 with p.expect_response(lambda r:r.url.endswith('/api/papers') and r.request.method=='POST') as r:click('Analyze paper')
 note('P10','Paper upload','201',str(r.value.status),r.value.status==201)
 obj=r.value.json();qs=obj['questions'];pid=obj['paper']['id']
 see('5 questions found');snap('upload')
 assert request('papers/'+pid+'/file').body()==sample.read_bytes()
 note('P11','PDF extraction and download','Five questions and matching original','Original bytes match',len(qs)==5)
 note('P12','Topic classification','Versioned predictions',', '.join(q['topic'] for q in qs),all(q['modelVersion'].startswith('classification-') for q in qs))
 note('P13','Semantic links','First two questions linked',obj['similarity'],qs[1]['id'] in qs[0]['similarIds'] and obj['similarity']=='semantic')
 go('/analysis');see('Revision priorities');snap('analysis')
 stats=request('stats').json()
 note('P14','Topic counts','Matches independent count',str(len(stats['topics']))+' categories',{t['topic']:t['count'] for t in stats['topics']}==collections.Counter(q['topic'] for q in qs))
 go('/questions');click('Edit & add reference')
 p.fill('[name=reference]','Mutual exclusion, hold and wait, no preemption and circular wait.')
 click('Save changes');see('Changes saved.');snap('reference')
 go('/written?question='+qs[0]['id'])
 p.locator('textarea').fill('Hold and wait, circular waiting and mutual exclusion.')
 with p.expect_response('**/api/grade') as gr:click('Check answer')
 see('Reference answer');snap('written')
 a=gr.value.json()['attempt']
 note('P15','Written practice','Saved written response',a['mode'],a['mode']=='written')
 note('P16','AI feedback','Version, class and feedback',a['modelVersion']+' '+a['label'],bool(a['feedback']))
 click('Finish session');see('Session complete')
 go('/viva?question=bank-3')
 click('Record answer');see('Stop recording');p.wait_for_timeout(4550)
 with p.expect_response('**/api/transcribe') as st:click('Stop recording')
 assert st.value.ok
 p.wait_for_function("document.querySelector('textarea').value.length>0")
 snap('speech')
 note('P17','Simulated microphone','Whisper transcript',st.value.json()['model_version']+' with synthetic English audio')
 corrected='The last item added to the stack is the first item removed.'
 p.locator('textarea').fill(corrected)
 with p.expect_response('**/api/grade') as gr:click('Check answer')
 see('Reference answer')
 note('P18','Transcript correction','Submit revised text','Saved edited text',gr.value.json()['attempt']['answer']==corrected)
 with p.expect_response('**/api/viva/next') as nxt:click('Next question')
 note('P19','Adaptive follow-up','Different eligible question','Previous item excluded',nxt.value.json()['question']['id']!='bank-3')
 go('/dashboard');see('Hello, Study');snap('dashboard')
 assert len(request('stats').json()['attempts'])==2
 note('P21','Dashboard','Two attempts','Two attempts after both modes')
 note('P20','Session results','Two saved assessments','Both modes persisted')
 leave();assert signin(student).ok
 go('/history');see('2 answers');snap('history')
 p.set_viewport_size({'width':360,'height':800});snap('history-mobile')
 p.set_viewport_size({'width':1400,'height':920})
 note('P22','Persistence','Two after login','History reopened after sign-out')
 leave();assert register(account())==201;see('Hello, Study')
 assert all(request(path).status==404 for path in ('papers/'+pid+'/file','papers/'+pid,'subjects/'+sid))
 assert request('papers/'+pid,'DELETE').status==404
 note('P23','Cross-user access','404','Second student denied records, PDF and deletion')
 leave();assert signin(student).ok;see('Hello, Study')
 assert request('subjects/'+sid,'DELETE').ok and request('papers/'+pid).status==404
 note('P09','Delete subject','Cascades to paper','Removed, subsequent read returned 404')
 leave()
 admin={'email':os.environ['TEST_ADMIN_EMAIL'],'password':os.environ['TEST_ADMIN_PASSWORD']}
 r=signin(admin);p.wait_for_url(url+'/dashboard')
 note('P04','Admin login','Admin role','Authenticated administrator',r.ok and request('profile').json()['user']['role']=='admin')
 go('/admin');see('Feedback overview');snap('admin')
 item=dict(topic='Digital Logic',text='What is the complement of 1?',reference='0',source='Boolean algebra')
 assert request('admin','POST',item).ok
 key=request('admin').json()['entries'][0]['id']
 assert request('admin/'+key,'PATCH',{**item,'reference':'Zero.'}).ok
 assert any(q['id']==key and q['reference']=='Zero.' for q in request('stats').json()['questions'])
 assert request('admin/'+key,'DELETE').ok
 note('P28','Admin dashboard','Usage, service and shared bank management','Overview, publish, edit and remove passed')
 assert not errs
 leave();b.close()
if __name__=='__main__':
 try:
  with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:run(pw,tmp)
 except Exception as e:
  import traceback
  print('Stopped at line',traceback.extract_tb(e.__traceback__)[1].lineno,type(e).__name__)
  sys.exit(1)
