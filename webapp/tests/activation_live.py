"""Opt in with dedicated synthetic accounts. Test submissions excluded from ratings."""
import datetime, json, os, secrets
from pathlib import Path
import fitz
import study_live as live
from playwright.sync_api import sync_playwright

results=[]
def check(name, ok):
    assert ok, name
    results.append(dict(check=name,status='pass',timestamp=datetime.datetime.now(datetime.timezone.utc).isoformat()))
    print(name,'pass',flush=True)
    Path('evaluation/activation_checks.json').write_text(json.dumps(results,indent=2)+'\n')

def feedback(page,signed):
    def mark_test(route):
        route.continue_(post_data=json.dumps({**route.request.post_data_json,'test':True}))
    page.route('**/api/reviews',mark_test)
    live.click(page,'Feedback')
    dialog=page.locator('dialog[open]')
    dialog.locator('[value="3"]').check()
    dialog.locator('textarea').fill('Synthetic QA, exclude from analytics '+secrets.token_hex(5))
    with page.expect_response('**/api/reviews') as receipt:
        dialog.get_by_role('button',name='Submit feedback').click()
    data=receipt.value.json()
    check(('student' if signed else 'anonymous')+' synthetic feedback insert and database readback',receipt.value.status==201 and data['persisted'] and data['signedIn']==signed)
    live.see(page,'Thank you.')
    dialog.get_by_role('button',name='Close').click()

if __name__=='__main__':
    assert os.getenv('LIVE_EXAMLENS')=='1'
    live.check=check
    with sync_playwright() as pw:
        proxy={'server':os.environ['HTTPS_PROXY']} if os.getenv('HTTPS_PROXY') else None
        b=pw.chromium.launch(executable_path='/usr/bin/chromium',proxy=proxy)
        v=b.new_page(viewport={'width':390,'height':850})
        live.go(v,'login')
        v.locator('button.large:enabled').wait_for()
        live.click(v,'Forgot password?')
        live.see(v,'Recover access')
        check('Recovery screen and provider gating',live.req(v,'auth/options').ok and v.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        feedback(v,False)
        check('visitor cannot read owner feedback',live.req(v,'owner/reviews').status==401)
        admin=live.login(b,'admin')
        check('admin cannot manage reviews',live.req(admin,'owner/reviews').status==403)
        p=live.login(b,'student')
        live.see(p,'Notifications')
        check('notifications visible',True)
        feedback(p,True)
        check('student denied owner reviews and staff MFA',live.req(p,'owner/reviews').status==403 and live.req(p,'factor',{}).status==403)
        stats=live.req(p,'stats').json()
        check('topic evidence and saved grades',len(stats['topics'])>0 and len(stats['attempts'])>0)
        q=next(x for x in stats['questions'] if x.get('study'))
        check('cross-account bookmark denied',live.req(admin,'organize',dict(op='bookmark',id=q['id'],value=True)).status==404)
        prior=q.get('bookmarked',False)
        def mark(value):
            assert live.req(p,'organize',dict(op='bookmark',id=q['id'],value=value)).ok
        mark(not prior)
        try:
            live.go(p,'files')
            live.see(p,'Print / Save as PDF')
            check('bookmark persists after navigation',next(x for x in live.req(p,'stats').json()['questions'] if x['id']==q['id'])['bookmarked']!=prior)
            p.get_by_label('Subject',exact=True).select_option(q['subjectId'])
            p.get_by_label('Export layout').select_option(label='Mock examination')
            p.locator('.printGuide h3').first.wait_for()
            doc=fitz.open(stream=p.pdf(prefer_css_page_size=True),filetype='pdf')
            text=' '.join(page.get_text() for page in doc)
            check('A4 mock PDF with marks and without answer labels',abs(doc[0].rect.width-595)<3 and 'marks' in text and 'Reference ·' not in text and 'ExamLens AI' in text)
        finally:
            mark(prior)
        result=live.req(p,'teach',dict(material=q['paperId'],query='deadlock',action='Prepare',level='Beginner',consent=False)).json()
        check('StudyLens cited Q&A',result['questions'][0]['answer']==result['passages'][0]['quote'])
        check('academic issue test persisted',live.req(p,'dispute',dict(page='/studylens',question=q['id'],text='Synthetic QA '+secrets.token_hex(5),category='Other academic issue',test=True)).json()['persisted'])
        b.close()
