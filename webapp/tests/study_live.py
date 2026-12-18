"""Production opt-in. Use dedicated synthetic evaluator accounts and an idle editor."""
import datetime, io, json, os, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
from reportlab.pdfgen.canvas import Canvas

site = 'https://examlens-ai.vercel.app'
out = Path('evaluation')
checks = []
def check(name, condition):
    if not condition:
        raise AssertionError(name)
    checks.append(dict(check=name, status='pass', timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat()))
    print(name, 'pass', flush=True)
    (out/'study_checks.json').write_text(json.dumps(checks,indent=2)+'\n')

def worksheet():
    data=io.BytesIO()
    c=Canvas(data)
    for i,line in enumerate(['Chapter 1 Operating Systems','Deadlock is a state in which processes wait indefinitely for resources.',
                            'Mutual exclusion means only one process can hold a resource at a time.',
                            'A queue is a first in first out data structure.','Total time = 8 + 4 milliseconds.']):
        c.drawString(40,760-25*i,line)
    c.showPage()
    c.drawString(40,760,'Chapter 2 Networks')
    c.drawString(40,730,'A protocol is a set of rules for communication between systems.')
    c.save()
    return data.getvalue()

def go(p,route):
    p.goto(site+'/'+route,wait_until='domcontentloaded')
def click(p,label):
    print('UI',label,flush=True)
    p.get_by_role('button',name=label,exact=True).first.click()
def see(p,label):
    p.get_by_text(label,exact=False).first.wait_for()
def req(p,route,data=None,method=None):
    return p.request.fetch(site+'/api/'+route,method=method or ('POST' if data is not None else 'GET'),data=data,timeout=80000)
def login(browser,role):
    p=browser.new_page(viewport={'width':1350,'height':900})
    p.set_default_timeout(65000)
    p.on('response',lambda r:print('Response',r.status,flush=True) if r.status>=400 else None)
    go(p,'login')
    for k in ['email','password']:
        p.fill('[name='+k+']',os.environ['TEST_'+role.upper()+'_'+k.upper()])
    click(p,'Log in')
    p.wait_for_url(site+'/dashboard')
    check(role+' login',req(p,'profile').json()['user']['role']==role)
    return p

def editor(p):
    go(p,'admin')
    click(p,'Website Editor')
    field=p.get_by_label('Announcement',exact=False)
    field.wait_for()
    existing=req(p,'manage').json()
    saved=existing['site']
    if existing['draft']!=saved:raise RuntimeError('Unpublished changes exist')
    marker='StudyLens AI is available from your dashboard.'
    try:
        field.fill(marker)
        click(p,'Preview')
        see(p,marker)
        click(p,'Close preview')
        click(p,'Save draft')
        see(p,'Changes saved.')
        check('Draft isolated from homepage',marker not in p.request.get(site+'/').text())
        go(p,'dashboard')
        go(p,'admin')
        field=p.get_by_label('Announcement',exact=False)
        click(p,'Website Editor')
        field.wait_for(timeout=15000)
        check('Reload saved draft',field.input_value()==marker)
        with p.expect_response('**/api/manage') as r:click(p,'Publish')
        assert r.value.ok
        go(p,'')
        see(p,marker)
        check('Live publication without deploy',p.locator('.notice').inner_text()==marker)
        check('Reject markup',req(p,'manage',dict(op='draft',content={**saved,'heading':'<b>Title</b>'})).status==400)
    finally:
        assert req(p,'manage',dict(op='publish',content=saved)).ok
        go(p,'')
        check('Original homepage restored',p.locator('.notice').count()==0 if not saved['announcement'] else p.locator('.notice').inner_text()==saved['announcement'])

def student(p,a):
    check('Deny CMS access',req(p,'manage').status==403 and req(p,'manage',{'op':'reset'}).status==403)
    go(p,'studylens')
    upload=p.locator('input[type=file]')
    upload.wait_for()
    docs=worksheet()
    upload.set_input_files([dict(name=n+'.pdf',mimeType='application/pdf',buffer=docs) for n in ['Demo handout','Demo chapters']])
    click(p,'Upload materials')
    see(p,'Demo chapters.pdf saved')
    p.get_by_label('Extracted text').wait_for()
    study=req(p,'study').json()
    m=study['materials'][0]
    path='study/'+m['id']
    check('Batch PDF extraction',len(study['materials'])>=2 and len(m['pages'])==2 and 'Deadlock' in m['pages'][0])
    check('Other account cannot edit',req(a,path,dict(op='rename',name='forbidden')).status==404)
    p.get_by_label('Extracted text').fill(m['pages'][0]+'\nA stack is a last in first out data structure.')
    click(p,'Save page corrections')
    see(p,'Changes saved.')
    check('Page edit persisted','A stack' in req(p,'study').json()['materials'][0]['pages'][0])
    with p.expect_response('**/api/'+path) as r:click(p,'Generate questions')
    check('Question generation',r.value.ok)
    see(p,'new questions saved')
    stats=req(p,'stats').json()
    qs=[q for q in stats['questions'] if q['paperId']==m['id']]
    check('Seven types and cited answers',len(set(q['study']['kind'] for q in qs))==7 and all(q['reference'] and q['page'] and q['source'] for q in qs))
    check('Past-paper match',any(q['study']['hits'] for q in qs))
    check('Numerical result',any(q['study']['kind']=='Numerical' and q['reference']=='12' for q in qs))
    click(p,'Mock exam')
    p.locator('input[type=radio]').first.check()
    click(p,'Review answers')
    click(p,'Save result')
    see(p,'Saved score')
    go(p,'progress')
    see(p,m['name'])
    check('Persisted exam',req(p,'study').json()['exams'][0]['total']==len(qs))
    for mode,kind in [('written','Short answer'),('viva','Viva')]:
        q=next(q for q in qs if q['study']['kind']==kind)
        go(p,mode+'?question='+q['id'])
        p.locator('textarea').first.fill(q['reference'])
        with p.expect_response('**/api/grade') as r:click(p,'Check answer')
        check(mode+' StudyLens grading',r.value.ok and r.value.json()['attempt']['questionId']==q['id'])
    go(p,'materials')
    see(p,'Manage material')
    p.set_viewport_size({'width':360,'height':800})
    p.evaluate('document.fonts.ready')
    check('Mobile materials layout',p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'))
    extra=study['materials'][1]
    if extra['name']=='Demo handout.pdf':
        route='study/'+extra['id']
        check('Rename material',req(p,route,dict(op='rename',name='Temporary handout')).ok)
        check('Remove temporary PDF',req(p,route,method='DELETE').ok)

if __name__=='__main__':
    if os.getenv('LIVE_EXAMLENS')!='1':raise SystemExit('Requires live test opt-in')
    try:
        with sync_playwright() as pw:
            proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('HTTPS_PROXY') else None
            b=pw.chromium.launch(executable_path='/usr/bin/chromium',proxy=proxy)
            a=login(b,'admin')
            editor(a)
            student(login(b,'student'),a)
            b.close()
    except Exception as e:
        print(type(e).__name__,[x.lineno for x in traceback.extract_tb(e.__traceback__) if x.filename==__file__])
        raise SystemExit(1)
