"""Integration tests use the existing local, authenticated service and synthetic inputs."""
import io, os, unittest, json
import httpx
from pathlib import Path
from reportlab.pdfgen import canvas
from inference.evaluation import checks

BASE="http://127.0.0.1:"+str(int(os.getenv("INFERENCE_TEST_PORT","7860")))
def client():
    token=os.getenv("INFERENCE_TOKEN")
    if not token:
        token=next(t.partition('=')[2] for t in Path('webapp/.env.local').read_text().splitlines() if t.startswith('INFERENCE_TOKEN='))
    return httpx.Client(base_url=BASE,timeout=25,headers={"Authorization":"Bearer "+token})

class Service(unittest.TestCase):
    def setUp(self):
        self.api=client()
        self.addCleanup(self.api.close)
    def test_authorization(self):
        self.assertEqual(httpx.get(BASE+'/models').status_code,401)
        self.assertEqual(self.api.get('/health').json(),{'status':'ok'})
        self.assertIn('answer_grader',self.api.get('/models').json())
    def test_validation(self):
        for path,body in [('/grade',{}),('/classify',{'questions':[' ']}),('/similarity',{'texts':['a']*101})]:
            self.assertEqual(self.api.post(path,json=body).status_code,422)
    def test_topics(self):
        rows=self.api.post('/classify',json={'questions':['123','What is a queue?']}).json()['items']
        self.assertTrue(rows[0]['unsupported'])
        self.assertEqual(len(rows[1]['alternatives']),2)
    def test_similarity(self):
        value=self.api.post('/similarity',json={'texts':['What is TCP?']*2}).json()
        self.assertGreater(value['pairs'][0]['score'],.99)
    def test_pdf(self):
        data=io.BytesIO()
        c=canvas.Canvas(data)
        c.drawString(50,720,'What is a stack?')
        c.save()
        r=self.api.post('/extract',files={'file':('paper.pdf',data.getvalue(),'application/pdf')})
        self.assertEqual(r.json()['pages'],['What is a stack?'])
        self.assertEqual(self.api.post('/extract',files={'file':('bad.pdf',b'bad')}).status_code,422)
    def test_invalid_speech(self):
        self.assertEqual(self.api.post('/transcribe',files={'file':('bad.wav',b'bad')}).status_code,422)
    def test_review(self):
        q='In which order does a stack remove items?'
        ref='It uses last in first out. The newest item is removed first.'
        for a in ['LIFO','We pop the most recently pushed element.','The oldest item is always removed first.','It does not use last in first out.','FIFO']:
            r=self.api.post('/grade',json={'answer':a,'question':q,'reference':ref}).json()
            self.assertTrue(r['review_required'])
            if a in ['LIFO','We pop the most recently pushed element.']:
                self.assertEqual(r['label'],'correct')
                self.assertIsNone(r['confidence'])
            else:
                self.assertEqual(r['label'],'incorrect')
                self.assertRegex(r['feedback'],r'contrast|negation|reversed')
        self.assertIsNone(checks(q,ref,'We remove the first added item last.')[0])
        self.assertIsNone(checks(q,ref,'It uses LIFO and FIFO.')[0])
        self.assertNotEqual(checks('What is x?', '-2', '2')[0],2)
