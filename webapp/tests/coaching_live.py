"""Opt-in, dedicated evaluator with synthetic fixtures only. Uses daily quota."""
import json,os,datetime
from playwright.sync_api import sync_playwright
import study_live as live

assert os.environ.get("LIVE_EXAMLENS") == "1"
results = {}
def check(name, condition):
    print(name, bool(condition), flush=True)
    results[name] = bool(condition)
    assert condition, name

live.check = check
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',proxy={'server':os.environ['HTTPS_PROXY']})
    p = live.login(browser,'student')
    stats = live.req(p,'stats').json()
    check('External enabled',stats['external'])
    check('Owner denied',live.req(p,'owner').status == 403)
    m = live.req(p,'study').json()['materials'][0]
    check('Synthetic PDF',m['name']=='Demo chapters.pdf' and 'Deadlock' in m['pages'][0])
    def review(task, data):
        print(task,data.get('provider'),data.get('model'),flush=True)
        check(task+' cited answer',data.get('provider')=='Groq' and data['text']
              and any(v['quote'].strip()==data['evidence'] for v in data['passages']))
        results[task+' model']=data['model']
    def teach(action,query,**kw):
        body=dict(action=action,query=query,level='Beginner',material='',consent=True)
        body.update(kw)
        r=live.req(p,'teach',body)
        check(action+' HTTP 200',r.status==200)
        return r.json()
    check('Local without consent',teach('Ask','What is deadlock?',material=m['id'],consent=False)['provider']=='Local retrieval')
    live.go(p,'studylens')
    p.get_by_placeholder('What is deadlock?').first.fill('What is deadlock?')
    box=p.locator('input[name=consent]').first
    box.check()
    with p.expect_response('**/api/teach') as r:
        live.click(p,'Find evidence')
    review('Teach',r.value.json())
    live.see(p,'Generated explanation')
    check('Consent cleared',not box.is_checked())
    prep=teach('Prepare','deadlock',material=m['id'])
    review('Prepare',prep)
    check('Solved questions',all(q['answer'] for q in prep['questions']) and len(prep['questions'])>0)
    a=next(x for x in stats['attempts'] if x['questionId']=='bank-3' and x['answer']=='The last item added to the stack is the first item removed.')
    review('Grade',teach('Grade','Review answer',attemptId=a['id']))
    current=live.req(p,'stats').json()
    check('Stored grade unchanged',a in current['attempts'])
    demo=next(x for x in stats['papers'] if x['title']=='Demo · Revision worksheet')
    sid=demo['subjectId']
    topics=[q['topic'] for q in live.req(p,'papers/'+demo['id']).json()['questions']]
    def scoped(t):
        rows=[q for q in stats['questions'] if not q.get('study') and q['topic']==t and q.get('subjectId')==sid]
        return rows and all(q['paperId']==demo['id'] for q in rows)
    topic=next(t for t in topics if scoped(t))
    check('Synthetic topic',scoped(topic))
    review('Topic',teach('Topic',topic,subjectId=sid))
    browser.close()
results['verified']=datetime.datetime.now(datetime.timezone.utc).isoformat()
(live.out/'coaching_checks.json').write_text(json.dumps(results,indent=2)+'\n')
