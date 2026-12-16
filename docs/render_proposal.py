"""Render pitch and proposal from Markdown. Requires ReportLab and Noto Sans."""
from pathlib import Path
import re
from xml.sax.saxutils import escape
from reportlab.lib.pagesizes import A4
from reportlab.lib.colors import HexColor
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph

HERE=Path(__file__).parent
for face,wt in [('Sans','Regular'),('Bold','Bold')]:
    pdfmetrics.registerFont(TTFont(face,f'/usr/share/fonts/truetype/noto/NotoSans-{wt}.ttf'))
pdfmetrics.registerFontFamily('Sans',normal='Sans',bold='Bold')
W,H=A4
L=44
B=W-2*L
INK='#172F3A'
TEAL='#006C61'
GREY='#425766'
SOFT='#E3F5F0'
LINE='#D7E4E7'

def draw(c,txt,x,top,size=10,bold=False,col=INK):
    c.setFont('Bold' if bold else 'Sans',size)
    c.setFillColor(HexColor(col))
    c.drawString(x,H-top-size,txt)

def box(c,x,top,w,h,color):
    c.setFillColor(HexColor(color))
    c.rect(x,H-top-h,w,h,fill=1,stroke=0)

def block(t,w,sz,col=INK,bold=False):
    s=re.sub(r'\*\*(.*?)\*\*',r'<b>\1</b>',escape(t))
    a=Paragraph(s,ParagraphStyle('t',fontName='Bold' if bold else 'Sans',fontSize=sz,
                  leading=sz*1.42,textColor=HexColor(col)))
    _,h=a.wrap(w,1000)
    return a,h

def render(c,title,i,n,text,sz):
    draw(c,'EXAMLENS   /   AI',L,30,10,True,TEAL)
    draw(c,title.upper()+'    •    DRAFT',W-230,31,9,True,GREY)
    box(c,L,55,B,1,LINE)
    box(c,L,H-52,B,1,LINE)
    draw(c,'COMPUTER SCIENCE     /     SEMESTER PROJECT',L,H-39,8,True,GREY)
    draw(c,f'{i:02}   /   {n:02}',W-90,H-40,9,True,TEAL)
    y=67
    lines=iter(text.strip().splitlines())
    for line in lines:
        if not line: continue
        if line.startswith('# '):
            draw(c,line[2:],L,y,23,True,INK)
            y+=43
        elif line.startswith('## '):
            draw(c,line[3:],L,y+4,13.4,True,TEAL)
            y+=27
        elif line.startswith('> '):
            a,h=block(line[2:],B-30,sz+1.25,TEAL,True)
            box(c,L,y,B,h+20,SOFT)
            box(c,L,y,3,h+20,TEAL)
            a.drawOn(c,L+14,H-y-h-10)
            y+=h+30
        elif line.startswith('```'):
            while not next(lines).startswith('```'): pass
            for idx,(head,desc) in enumerate([('01   Browser','React interface'),('02   Vercel','Node.js routes')]):
                x=L+144*idx
                box(c,x,y+18,120,50,SOFT)
                draw(c,head,x+9,y+25,10,True,TEAL)
                draw(c,desc,x+9,y+41,9.75)
            c.setStrokeColor(HexColor(TEAL))
            for x1,x2 in [(L+120,L+144),(L+264,L+284)]:
                c.line(x1,H-y-43,x2,H-y-43)
            c.line(L+284,H-y-13,L+284,H-y-73)
            for idx,head in enumerate(['Atlas    /    Student records','Cloudinary    /    Private files','Python service    /    Inference']):
                box(c,L+302,y+30*idx,B-302,26,INK)
                draw(c,head,L+312,y+30*idx+5,9.4,True,'#FFFFFF')
                c.line(L+284,H-y-13-30*idx,L+302,H-y-13-30*idx)
            y+=94
        elif line.startswith('|'):
            rows=[line]
            for r in lines:
                if not r.startswith('|'):break
                if not r.startswith('|---'): rows.append(r)
            for j,r in enumerate(rows):
                fields=[f.strip() for f in r.strip('|').split('|')]
                widths=[138,52,B-190] if len(fields)==3 else [126,B-126]
                cells=[block(t,w-17,sz-.3,'#FFFFFF' if j==0 else INK,j==0 or k==0)
                       for k,(t,w) in enumerate(zip(fields,widths))]
                ht=max(h for a,h in cells)+9
                box(c,L,y,B,ht,INK if j==0 else ('#F0F6F6' if j%2 else '#F9FBFB'))
                x=L
                for (a,h),w in zip(cells,widths):
                    a.drawOn(c,x+8,H-y-h-4)
                    x+=w
                y+=ht
            y+=9
        else:
            a,h=block(line,B,sz)
            a.drawOn(c,L,H-y-h)
            y+=h+7
    return y

if __name__=='__main__':
    for src,title in [('proposal','Project proposal'),('pitch','One-page pitch')]:
        pages=(HERE/f'{src}.md').read_text(encoding='utf-8').split('\n---\n')
        c=Canvas(str(HERE/f'{src}.pdf'),pagesize=A4,invariant=1)
        c.setTitle('ExamLens AI | '+title)
        c.setAuthor('ExamLens AI')
        for i,page in enumerate(pages,1):
            for step in range(17):
                size=11.25-step*.125
                probe=Canvas(None,pagesize=A4)
                if render(probe,title,i,len(pages),page,size)<H-60: break
            end=render(c,title,i,len(pages),page,size)
            assert end<H-60,(i,end)
            print(src,i,size,round(end))
            c.showPage()
        c.save()
