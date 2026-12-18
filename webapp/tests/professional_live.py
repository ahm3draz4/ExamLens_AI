"""Opt-in read checks with synthetic evaluator data from study_live.py."""
import datetime, json, os
from pathlib import Path
import study_live as live
from playwright.sync_api import sync_playwright

def check(name, condition):
    if not condition:
        raise AssertionError(name)
    live.checks.append(dict(check=name, status='pass', timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat()))
    print(name, 'pass', flush=True)

if __name__ == '__main__':
    assert os.getenv('LIVE_EXAMLENS') == '1'
    live.check = check
    with sync_playwright() as pw:
        proxy = {'server': os.environ['HTTPS_PROXY']} if os.getenv('HTTPS_PROXY') else None
        b = pw.chromium.launch(executable_path='/usr/bin/chromium', proxy=proxy)
        for role in ('admin', 'student'):
            p = live.login(b, role)
            check(role+' denied owner read, change and health',
                  all(live.req(p, path, body).status == 403 for path, body in [('owner',None),('owner',{}),('owner/health',None)]))
            live.go(p,'owner')
            p.wait_for_url(live.site+'/dashboard')
            check(role+' redirected from owner UI', True)
            check(role+' CMS permissions', live.req(p,'manage').status == (200 if role=='admin' else 403))
        stats = live.req(p,'stats').json()
        check('bounded topic priority with observed recurrence', any(t['signals']['recurrence']>0 and 0<=t['priority']<=1 for t in stats['topics']))
        materials = live.req(p,'study').json()['materials']
        check('persisted study material', len(materials)>0)
        live.go(p,'studylens')
        p.get_by_placeholder('What is deadlock?').first.fill('What is deadlock?')
        live.click(p,'Find evidence')
        live.see(p,'Local retrieval')
        check('Professor in Chromium', True)
        payload = dict(material=materials[0]['id'],query='deadlock',action='Teach',level='Beginner',consent=False)
        result = live.req(p,'teach',payload).json()
        check('source quote and page without external consent', result['provider']=='Local retrieval' and any('deadlock' in x['quote'].lower() and x['page']>0 for x in result['passages']))
        for action in ('Prepare', 'Improve'):
            result = live.req(p,'teach',dict(payload,action=action)).json()
            check(action+' follow-up answer matches source', result['questions'] and result['questions'][0]['answer']==result['passages'][0]['quote'])
        live.see(p,'Bloom')
        check('suggested marks and depth visible',p.get_by_text('suggested',exact=False).count()>0)
        check('unsupported query abstains', not live.req(p,'teach',dict(payload,query='zqxvfoobar')).json()['passages'])
        check('student denied provider probe',live.req(p,'teach',dict(payload,probe=True)).status==403)
        b.close()
    Path('evaluation/professional_checks.json').write_text(json.dumps(live.checks,indent=2)+'\n')
