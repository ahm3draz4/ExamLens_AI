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
 visitor=b.new_page()
 before=get()['insights']['views']
 with visitor.expect_response('**/api/visit') as ping:
  visitor.goto(base+'/')
 assert ping.value.status==200
 visitor.wait_for_timeout(1450)
 with visitor.expect_response('**/api/visit') as departure:
  visitor.goto(base+'/privacy')
 assert departure.value.status==200
 assert get()['insights']['views']>before
 assert get()['insights']['measured']>0
 print('traffic readback and duration passed',flush=True)
 p.goto(base+'/owner')

 p.get_by_text('Unique visitor browsers',exact=True).wait_for()
 urls=p.locator('nav[aria-label="Owner controls"] a').evaluate_all('(links)=>links.map(x=>[x.href,x.title])')
 assert len(urls)==16
 assert a.request.get(base+'/owner/tokens',max_redirects=0).status in [307,308]
 for url,title in urls:
  p.goto(url,wait_until='domcontentloaded')
  p.get_by_role('heading',name=title,exact=True,level=1).wait_for()
  p.get_by_role('button',name='Retry',exact=True).wait_for(state='hidden')
  p.wait_for_function('()=>!document.body.innerText.includes("Loading controls")')
  assert 'Application telemetry' not in p.locator('body').inner_text()
  if title=='Settings':
   assert p.get_by_text('Configuration history').is_visible() and not p.locator('.ocCards').count()
  if title=='Token Usage':assert p.get_by_text('Input tokens',exact=True).is_visible()
  assert p.get_by_role('button',name='Retry',exact=True).count()==0
  print('opened',title,flush=True)
 p.set_viewport_size({'width':390,'height':844})
 p.goto(base+'/owner/analytics')
 p.get_by_text('Returning browsers',exact=True).wait_for()
 assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
 p.get_by_label('Toggle navigation').click()
 p.get_by_label('Toggle color theme').click()
 assert p.locator('.nightPortal').count()
 p.set_viewport_size({'width':1450,'height':900})

 p.get_by_role('link',name='Appearance').click()
 p.get_by_text('Preview appearance').click()

 d=get(); cfg=d['config']
 assert post(cfg,d['revision'],False).status==400
 assert post({**cfg,'ink':'#ffffff'},d['revision']).status==400
 print('owner UI, admin denied, confirmation, contrast pass',flush=True)
 new={**cfg,'routerChosen':True,'maintenance':True,'radius':16,'disabled':['registration','teacher']}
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
  assert r.ok and get()['config']=={**cfg,'routerChosen':True}
 assert any(e['action']=='owner/restore' and e['result']=='success' for e in get()['entries'])
 print('restore, audit pass',flush=True)
 p.locator('.ocTop summary').click()
 p.get_by_role('button',name='Log out').click()
 p.wait_for_url(base+'/login')
 assert p.request.get(base+'/api/owner').status==401
 print('logout revoked access',flush=True)
 b.close()
