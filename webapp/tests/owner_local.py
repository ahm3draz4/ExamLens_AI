"""Only run on disposable local SQLite with synthetic Owner and Admin. Changes and restores settings."""
import os
from playwright.sync_api import sync_playwright
assert os.getenv('EXAMLENS_LOCAL')=='1'
base='http://127.0.0.1:3160'

def account(role):
 p=b.new_page()
 a={k:os.environ['TEST_'+role.upper()+'_'+k.upper()] for k in ('email','password')}
 r=p.request.post(base+'/api/auth/login',data={k:a[k] for k in ('email','password')})
 print(role,r.status,flush=True)
 assert r.ok and r.json()['user']['role']==role
 return p
def post(cfg,rev,confirm=True):
 return p.request.post(base+'/api/owner',data=dict(op='save',value=cfg,revision=rev,confirm='CONFIRM' if confirm else ''))
def get():return p.request.get(base+'/api/owner').json()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=account('owner')
 a=account('admin')
 assert a.request.get(base+'/api/owner').status==403
 p.goto(base+'/owner')

 p.get_by_text('Saved learning activity').wait_for()
 p.get_by_role('button',name='Appearance').click()
 p.get_by_text('Preview appearance').click()

 d=get(); cfg=d['config']
 assert post(cfg,d['revision'],False).status==400
 assert post({**cfg,'ink':'#ffffff'},d['revision']).status==400
 print('owner UI, admin denied, confirmation, contrast pass',flush=True)
 new={**cfg,'maintenance':True,'radius':16,'disabled':['registration','teacher']}
 try:
  r=post(new,d['revision']);print('save',r.status);assert r.ok
  assert a.request.get(base+'/api/stats').status==503
  assert p.request.get(base+'/api/stats').status==200
  assert p.request.post(base+'/api/auth/register',data={}).status==503
  assert p.request.post(base+'/api/teach',data=dict(action='Ask',material='id',query='abc',consent=False,level='Beginner')).status==403
  assert get()['config']==new
  print('maintenance, flags, owner bypass and persisted config pass',flush=True)
 finally:
  r=p.request.post(base+'/api/owner',data=dict(op='restore',value=0,confirm='CONFIRM',revision=d['revision']+1))
  assert r.ok and get()['config']==cfg
 assert any(e['action']=='owner/restore' and e['result']=='success' for e in get()['entries'])
 print('restore, audit pass',flush=True)
 b.close()
