"""Render the student presentation plus three closing frames for the demo."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pathlib import Path
from PIL import Image
import sys,fitz,textwrap
film=Path(sys.argv[1])
out=Path('../artifacts/submission/ExamLens_Presentation.pdf')
for n,f in [('d','DejaVuSans'),('b','DejaVuSans-Bold'),('s','DejaVuSerif')]:pdfmetrics.registerFont(TTFont(n,'/usr/share/fonts/truetype/dejavu/'+f+'.ttf'))
c=Canvas(str(out),pagesize=(1200,700));c.setTitle('ExamLens AI | Past-paper analysis and adaptive viva preparation');c.setAuthor('Ahmed Raza')
dark='#103e36';ink='#183c35';leaf='#327356';lime='#e0f496';paper='#fafaf4';white='#ffffff';rust='#a33e1e'
def box(x,y,w,h,bg,r=14):
 c.setFillColor(HexColor(bg));c.roundRect(x,y,w,h,r,fill=1,stroke=0)
def txt(x,y,t,size=21,col=ink,font='d',limit=1092):
 while pdfmetrics.stringWidth(t,font,size)>limit:size-=.25
 c.setFillColor(HexColor(col));c.setFont(font,size);c.drawString(x,y,t)
def screen(name,x,y,w):
 file=Path('evaluation/screenshots')/('production' if name=='home' else 'local')/(name+'.png')
 h=w*Image.open(file).height/Image.open(file).width
 box(x-6,y-6,w+12,h+12,'#c4d6cc',12);c.drawImage(str(file),x,y,w,h)
def begin(n,tag,title,night=False):
 if n>1:c.showPage()
 bg=dark if night else paper;fg=white if night else ink
 box(0,0,1200,700,bg,0)
 txt(54,644,'EXAMLENS AI     /     '+tag.upper(),16,lime if night else leaf,'b')
 txt(54,561,title,47,fg,'s')
 txt(54,28,'Ahmed Raza    •    University of Lahore    /    Robotics and AI',15,fg)
 txt(1094,28,'%02d / 10'%n,15,fg,'b')
def lines(rows,x=54,y=465,width=34):
 for title,body in rows:
  txt(x,y,title,23,leaf,'b',395)
  for i,t in enumerate(textwrap.wrap(body,width)):txt(x,y-35-28*i,t,19,ink)
  y-=138
begin(1,'Semester project','Past papers, turned into practice.',True)
txt(54,454,'ExamLens AI',61,lime,'s')
for i,l in enumerate(['AI-Powered Past-Paper Analysis','and Adaptive Viva Preparation','System']):txt(58,379-i*39,l,28,white)
txt(58,161,'examlens-ai.vercel.app',24,lime,'b')
screen('home',583,109,552)
begin(2,'Problem','What should I revise next?')
lines([('Audience','Computer science students revising from past papers.'),('Current friction','Similar questions are easy to miss when exam wording changes.'),('Evidence gap','Discovery interviews and a five-student study are pending.')])
for i,(a,t) in enumerate([('01','Organize past papers'),('02','Trace recurring concepts'),('03','Answer and check the source')]):
 y=405-i*126; box(514,y,630,102,dark);txt(541,y+40,a,23,lime,'b');txt(610,y+39,t,26,white,'s')
for n,title,shot,rows in [
 (3,'From the PDF to a topic profile','analysis',[('Extract','Read page text, split numbered items and review the result.'),('Classify','An eight-class topic model can abstain on uncertain inputs.'),('Compare','MiniLM links related wording. Bars show historical frequency.')]),
 (4,'A reference before a grade','written',[('Grounding','Supply a checked answer or use the cited practice bank.'),('Assessment','Compare three labels with a reference and check for contradictions.'),('Follow-up','Revisit omissions and explain the answer in your own words.')]),
 (5,'A spoken answer stays editable','speech',[('Capture','Record a short English response or type directly.'),('Correct','Whisper Base can mishear technical words. Edit before submitting.'),('Adapt','Frequency, syllabus and reliable past attempts guide practice.')]),
 (6,'Role boundaries and feedback','admin',[('Private by default','Sessions bind every record access to the signed-in user.'),('Administration','An administrator publishes sourced questions and sees totals.'),('Evidence','Browser checks exercise denied access and cross-user isolation.')])]:
 begin(n,'Product walkthrough',title)
 lines(rows);screen(shot,484,104,654)
 txt(484,72,'Local workflow with real models and synthetic records',16,leaf,'b')
begin(7,'Dataset design','V3 preserves independent evaluation')
for i,(x,name,t,v,h) in enumerate([(54,'Eight topics','1,630','327','329'),(430,'Fine topics¹','2,213','442','443'),(806,'Grading','7,659','1,614','1,882')]):
 box(x,205,342,280,dark);txt(x+24,430,name,27,lime,'b')
 for j,(label,num) in enumerate([('Training',t),('Validation',v),('Test',h)]):
  txt(x+24,370-j*56,label,22,white);txt(x+204,370-j*56,num,24,white,'b')
txt(54,142,'Plus 4,228 unseen-domain grading answers. All 18,988 ASAG source rows matched across formats.',21)
txt(54,95,'¹ Separate 27-topic task, outside the deployed classifier. V3 quarantined 735 rows.',19,leaf)
begin(8,'Architecture','Who owns the decision?',True)
for x,name,body in [(54,'Browser','React study interface'),(451,'Next.js','Session, limits, validation'),(848,'FastAPI','Private inference')]:
 box(x,378,295,112,paper);txt(x+20,436,name,27,ink,'b');txt(x+20,400,body,18,ink,'d',255)
for x in (366,763):txt(x,411,'↔',45,lime)
for x,txt1,txt2 in [(54,'MongoDB Atlas','Student records'),(451,'Cloudinary','Authenticated PDFs'),(848,'Whisper Base','Speech service')]:
 box(x,152,295,104,lime);txt(x+18,211,txt1,24,ink,'b');txt(x+18,175,txt2,18)
for x,y in [(200,600),(600,600),(995,995)]:
 c.setStrokeColor(HexColor(white));c.setLineWidth(2);c.line(y,378,x,256)
txt(54,90,'Configured architecture. Atlas authentication is still pending.',19,white)
begin(9,'Evaluation','Classification is the stronger task')
for i,(title,val,n) in enumerate([('Topic classifier',89.15,329),('Unseen questions',45.97,1882),('Unseen domains',54.95,4228)]):
 y=447-128*i;txt(55,y,title,23,ink,'b');txt(55,y-35,f'{n:,} test rows',17,leaf)
 box(380,y-19,596,35,'#dae4db');box(380,y-19,5.96*val,35,leaf if not i else rust)
 txt(998,y-15,f'{val:.2f}%',30,ink,'b')
txt(55,98,'Test macro F1 above. On 1,614 validation answers, the baseline scored 50.35% and DistilBERT 46.65%.',20)
begin(10,'Conclusion','Check the reference. Practice again.',True)
for i,(title,t) in enumerate([('Evidence','17 production inference checks and 30 local browser/API checks passed.'),('Access','Atlas rejected login. Verify production accounts and storage before submission.'),('Next study','Observe five students, study partial credit and measure transcription errors.')]):
 y=444-128*i;txt(56,y,title,24,lime,'b');txt(56,y-43,t,24,white)
txt(56,84,'examlens-ai.vercel.app     /     Sources and AI assistance in the report',19,lime)
c.save()
doc=fitz.open(out)
for j,i in enumerate([7,8,9],11):doc[i].get_pixmap(matrix=fitz.Matrix(1.2,1.2)).save(film/f'{j}.png')
print('slides',len(doc))
