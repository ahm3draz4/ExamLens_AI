"""Make the evidence report and slides. Run from the repository root with ReportLab."""
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from reportlab.lib.utils import simpleSplit
import json
for n,w in [('Regular','Regular'),('Bold','Bold')]:
 pdfmetrics.registerFont(TTFont(n,'/usr/share/fonts/truetype/noto/NotoSans-'+w+'.ttf'))
data=[
('01    Introduction','From papers to practice',
 'ExamLens helps computer science students decide which concepts to revisit and rehearse an explanation.',
 'A student creates a subject, uploads a paper and checks the extracted questions. Topic frequencies guide a written or spoken practice session. The student supplies a trusted reference or chooses a built-in question. The system saves the attempt and comparison.',
 'The proposed benefit is less time sorting past papers and more time practising. Interviews, instructor approval and a measured effect on learning remain outstanding. This is an engineering report for student review.',
 'docs/screens/home.png'),
('02    Background and related work','Why keep a question history?',
 'Manual counting misses some variations in wording. A standalone chat can explain a concept but needs context to track a student’s work across papers.',
 'A document assistant such as ChatPDF helps readers consult a single source. ExamLens keeps the paper, corrected question, topic and past attempts together. A student can follow a repeated topic into a new session and return to the original question.',
 'This distinction is a design hypothesis. Test it by comparing time to identify a recurring topic with a manual workflow and asking students where the comparison is unclear. Frequency is not a prediction of future exams.',
 'docs/screens/analysis.png'),
('03    Requirements','What a student must be able to do',
 'A returning learner needs a private workspace, a way to correct extraction errors and an explanation that can be challenged.',
 'The design assumes an English-speaking CS undergraduate who alternates between a phone and laptop. No participant is represented by this persona. The ten stories in design.md cover account access, subjects, paper import, edits, prioritization, two practice modes, follow-up, history and preferences.',
 'Accept a paper only after checking type, size and ownership. Require a reference before grading. Offer a typed fallback for speech. Verify that another account cannot access the paper even with its identifier.',
 'docs/screens/dashboard.png'),
('04    System design','One authenticated workflow',
 'The browser talks to Next.js. The Node backend owns access checks, validation, quotas, persistence and model requests.',
 'The production design uses an indexed MongoDB account document with a revision guard and a separate quota collection. Authenticated Cloudinary files use random identifiers. Local tests use SQLite and restricted files. No model or database credentials are sent to browsers.',
 'The Python service classifies, grades, matches questions, extracts PDFs and supports transcription. Node checks responses before saving. See design.md for the wireframes, logical schema and endpoint table.',
 'diagram'),
('05    Implementation','Topic classification',
 'Word and character TF-IDF features feed multinomial Naive Bayes. This approach was selected on validation performance among the measured candidates.',
 'We withheld 13 potential cross-partition topic variants. Broad classification uses 1,630 training rows, 327 validation rows and 329 test questions. The 27 fine-topic categories remain independent. Unknown topics and missing diagrams can require manual correction.',
 'The existing classifier measured 89.15% macro F1 and 89.36% accuracy on the test set. Practice priority combines observed frequency, non-flagged performance and syllabus matches. It omits missing components and rescales the remainder.',
 'ml/results/topic_classifier/confusion_test.png'),
('06    Testing and evaluation','Grading needs human review',
 'On 1,882 unseen-question answers the CPU model scored 45.97% macro F1. DistilBERT has no results yet.',
 'The grader combines lexical and latent similarity with gradient boosting. Its validation cohort contains 1,614 answers. A decision adjustment increased validation macro F1 from 50.35% to 50.47% while accuracy fell from 51.36% to 50.99%. We did not reassess the test set.',
 'Negation and terse answers can reverse the intended meaning. The interface flags possible contradictions and shows the reference. The original classifier matched 14 of 21 frozen examples, a subset of the original test data. The tool must not assign academic marks.',
 'ml/results/answer_grader/confusion_test.png'),
('06    Verification evidence','A complete local session',
 'Chromium exercised registration, a five-question PDF, reference editing, written and typed viva practice, history and preferences.',
 'Twelve Python tests and three Node API suites passed. An early form submission exposed a failure before client initialization. The revised form waits for readiness and uses POST. A second account received 404 on private resources. Type checking, lint and the final production build passed.',
 'This evidence covers a local environment and 360 px and 1390 px browser windows. Genuine student trials, a second device and browser, slow-network testing and successful speech recognition are still needed. See testing_report.md for the test matrix.',
 'docs/screens/dashboard-mobile.png'),
('07    Deployment','Two Vercel builds are ready',
 'The web and inference deployments reached READY. The workspace proxy denied the live requests, so neither passed production acceptance.',
 'Production addresses are examlens-ai.vercel.app and examlens-ai-grader.vercel.app. The web service uses sensitive project settings. The worker bundles verified CPU models. Atlas SRV resolution failed from development. Cloudinary rejected authentication. Its keys were withheld from production.',
 'The lightweight worker lacks the large speech and embedding weights. Local inference used character similarity and typed answers. Confirm the live URLs, application logs, provider limits, private file delivery and account persistence before inviting students.',
 'status'),
('08    Conclusion and future work','What remains to be demonstrated',
 'The topic model supports exploratory revision. The answer grader remains too unreliable for decisions about student attainment.',
 'First verify private storage, model downloads and live requests. Run the private GPU notebook once, retaining the best checkpoint by validation macro F1. Compare the transformer against the frozen CPU model using the same validation cases. Keep independent partitions sealed.',
 'Observe five consenting students using the live application. Document points of confusion, revise the workflow and repeat acceptance checks. Record a narrated demonstration on the live URL. No student participation, approval or deployment success is inferred from this draft.',
 'ml/results/answer_grader/model_selection.png'),
('09    Sources and appendices','Evidence and attribution',
 'Original course specification • From Idea to Live AI App, semester guide, pp. 4–35. Its marking weights are indicative.',
 'Data sources include Sahu (2025), GATE CSE on Kaggle, Mendeley w5zt9n6vsc/2, Dzikovska et al. (2013), SemEval Task 7, Filighera et al. (2022), SAF English, and Meyer, Breuer & Fürst, ASAG2024. DigiKlausur remains outside V3. See datasets/audit/licence_report.md for terms and changes.',
 'OpenAI ChatGPT and Codex assisted with planning, implementation, training scripts, debugging, evaluation and drafting. The team must declare this support and explain all submitted work. See ai_declaration.md for the draft statement.',
 'refs')]
ink='#123e34';teal='#147260';lime='#e2f69a';paper='#faf9f3'
def rect(x,y,a,b,color):
 c.setFillColor(HexColor(color));c.roundRect(x,y,a,b,10,stroke=0,fill=1)
def text(x,y,s,size=11,weight='Regular',color=ink,width=None):
 c.setFillColor(HexColor(color));c.setFont(weight,size)
 for line in simpleSplit(s,weight,size,width or W-2*x):
  c.drawString(x,y,line);y-=size*1.43
 return y
def panel(asset,x,y,w,h):
 if asset in ['diagram','status','refs']:
  lines={'diagram':['01   Student browser   →   Next.js on Vercel','02   Node routes   →   identity, owner and limits','03   FastAPI   →   models and extraction','04   Atlas and storage   →   history and feedback'],
  'status':['Vercel builds     /     READY','End-to-end production     /     unverified','Cloudinary     /     401 secret mismatch','Atlas     /     local DNS failed'],
  'refs':['01   Design, acceptance tests and screenshots','02   Data audit, exclusions and model cards','03   Research protocol and demo rehearsal','04   github.com/ahm3draz4/ExamLens_AI']}[asset]
  for j,s in enumerate(lines):
   yy=y+(3-j)*(h/4)
   rect(x,yy,w,h/4-7,ink if j==0 else '#e3eedf')
   text(x+18,yy+h/8-8,s,13,'Bold',lime if j==0 else ink,w-32)
 else:
  im=ImageReader(asset);a,b=im.getSize();k=min(w/a,h/b)
  c.drawImage(im,x+(w-a*k)/2,y+(h-b*k)/2,a*k,b*k,mask='auto')
for slides in [False,True]:
 W,H=(960,540) if slides else (595,842)
 c=Canvas('docs/'+('presentation' if slides else 'project_report')+'.pdf',pagesize=(W,H))
 c.setTitle('ExamLens AI | '+('Presentation' if slides else 'Project report')+' | Review draft')
 for i,(tag,title,lead,body,end,asset) in enumerate(data,1):
  c.setFillColor(HexColor(paper));c.rect(0,0,W,H,fill=1,stroke=0)
  rect(40,H-65,128,29,ink);text(52,H-55,'EXAMLENS   /   AI',11,'Bold',lime,120)
  text(190,H-55,tag.upper(),10,'Bold',teal,350)
  c.bookmarkPage('p'+str(i));c.addOutlineEntry(title,'p'+str(i))
  if slides:
   y=text(40,415,title,29,'Bold',ink,392)
   y=text(40,y-16,lead,18,'Regular',ink,387)
   assert y>87,(i,y)
   panel(asset,451,80,469,370)
   text(40,67,' '.join(body.split('. ')[:1]).rstrip('.')+'.',11,'Regular',teal,398)
  else:
   y=text(40,724,title,23,'Bold')
   y=text(40,y-10,lead,14,'Bold',teal)
   y=text(40,y-10,body,11.2)
   y=text(40,y-10,end,11.2)
   assert y>280,(i,y)
   panel(asset,40,74,W-80,y-94)
  text(40,24,'STUDENT REVIEW DRAFT     /     16 DEC 2026',9,'Bold',teal,350)
  text(W-91,24,f'{i:02}   /   10',9,'Bold',teal,80)
  c.showPage()
 c.save()
