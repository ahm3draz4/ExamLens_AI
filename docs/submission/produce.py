"""Generate synchronized English narration and assemble recorded browser chapters.
Usage: python docs/submission/produce.py DIR [--render]. DIR must contain numbered
01.webm through 12.webm clips and slides 13.png through 15.png for --render.
"""
from pathlib import Path
import subprocess,sys,wave
root=Path(__file__).resolve().parents[2]
out=root.parent/'artifacts/submission'
clips=Path(sys.argv[1]).resolve()
scripts=[
('The problem','Exam Lens helps computer science students decide what to practice from a pile of past papers. Imagine finding the same idea in two exams, asked in different words. Can you explain it aloud, as well as recognize it on paper? This recording uses a synthetic English narrator.'),
('Account access','Here is the registration form on the live Vercel site. Credentials stay off screen. The original study walkthrough uses local test storage and real models. The later Study Lens and editor chapters show the live site after database access was repaired.'),
('Organize a subject','Start by creating a subject. A subject keeps the papers, topics and practice questions together. If you have a syllabus, enter the topics you want to emphasize. Here we will leave that optional field empty and use the paper itself.'),
('Upload and validation','We will try an invalid file first. Even though its name ends in P D F, the application checks the actual file header. Now select the original five question worksheet included with the project. The service reads the text, separates numbered items and preserves page references for review.'),
('Read the evidence','Two questions ask about deadlock. Both belong to operating systems. This bar represents two out of five questions. Mini L M compares the meaning of different wordings. Repetition is evidence about these papers only. It cannot tell us what will appear on the next exam.'),
('Verify a reference','The question bank shows related questions together. Check the extracted text and open the editor. The student supplies a verified answer before grading. Here we enter four necessary conditions for deadlock. The system will compare the response against that reference, instead of guessing an answer key from the question.'),
('Written practice','Now try the first question in writing. This answer gives three conditions. Compare it with the reference. What is missing? No preemption. Notice the review warning. A classifier can miss a valid phrase, or overlook a gap. The useful next step is to check the answer and practice the missing idea.'),
('Spoken viva','For the oral session we select a question about stacks. The browser recorder is receiving a synthetic microphone sample. Whisper turns audio into editable text. Technical words can be misheard, so the student checks the transcript and rephrases it before sending. Now the next question excludes the one just answered. Typing also works without a microphone.'),
('History and priorities','The dashboard now shows both attempts. Open history to revisit feedback and compare the original answer with the saved reference. Performance can change revision priorities. Uncertain answers flagged for review are excluded from the weakness calculation, so a questionable grade does not automatically change the study plan.'),
('Restricted administration','The administrator sees anonymous totals for accounts, usage and feedback, plus the model versions. An administrator can publish a question with its subject, citation and checked answer. An ordinary account was denied access to these operations. The dashboard keeps personal papers and answers private.'),
('StudyLens AI','On the live website, two uploaded study P D Fs produced seven question types. Review the extracted passages, flip a card and try a mock exam. Templates use page evidence. The topic classifier helps connect concepts to past papers.'),
('Website editor','This is the live administrator view. Drafts can be previewed before publication. Our test published a short announcement, verified it on the homepage and restored the original.'),
('System architecture','The Next J S server checks the session and validates requests. A private Fast A P I service loads the trained models. Moving speech recognition to its own service solved a deployment size limit. The production inference tests included actual document extraction, similarity, grading and speech.'),
('Measured performance','Topic classification reached eighty nine point one five percent macro F one. The original answer grader reached forty five point nine seven percent on unseen questions. On validation, the fine tuned transformer scored below the baseline. That is why we retained the existing model and require students to check the reference.'),
('Limits and next steps','This prototype connects past paper analysis with targeted practice. Both roles and saved history passed live checks. A missing deadlock condition still received credit, so always check the source. A future study should observe real learners.')
]
def run(*args):
 subprocess.run(['ffmpeg','-y','-loglevel','error',*map(str,args)],check=True,cwd=clips)
def duration(path):
 return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',path]))
text='# ExamLens AI demonstration\n\nSynthetic narration using Flite SLT. The microphone sample is synthetic.\n'
total=0
for i,(title,script) in enumerate(scripts,1):
 n=f'{i:02}';src=clips/(n+'.txt');src.write_text(script)
 wav=clips/(n+'.wav')
 run('-f','lavfi','-i',f'flite=textfile={src}:voice=slt','-af','atempo=0.94,apad=pad_dur=1.4',wav)
 with wave.open(str(wav)) as r:t=r.getnframes()/r.getframerate()
 text+=f'\n## {int(total)//60}:{int(total)%60:02} · {title}\n\n{script}\n'
 total+=t
 if '--render' not in sys.argv or ('--reuse' in sys.argv and i in [1,*range(3,11)] and (clips/(n+'.mp4')).exists()):continue
 if i<13:
  d=duration(clips/(n+'.webm'))
  start=min(d*.42,1.6 if i in (1,2) else 1.15)
  video=['-ss',str(start),'-i',n+'.webm']
  speed=t/(d-start)
 else:video=['-loop','1','-framerate','15','-i',n+'.png'];speed=1
 label='LIVE VERCEL' if i in (1,2,11,12) else 'LOCAL WORKFLOW' if i<=10 else 'PROJECT EVIDENCE'
 cap=f'{n}    /    {label}      •      {title}'
 vf=f"setpts={speed}*(PTS-STARTPTS),fps=15,scale=1440:838:force_original_aspect_ratio=decrease,pad=1440:900:(ow-iw)/2:62:color=0xf9faf6,drawbox=x=0:y=0:w=iw:h=62:color=0x103e36:t=fill,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:text='{cap}':fontcolor=0xe0f496:fontsize=22:x=36:y=16,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='ExamLens AI   /   Synthetic narration':fontcolor=white:fontsize=19:x=w-tw-35:y=18,tpad=stop_mode=clone:stop_duration=2"
 print(n,t,round(speed,2),flush=True)
 run(*video,'-i',wav,'-vf',vf,'-t',str(t),'-c:v','libx264','-threads','3','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-af','loudnorm=I=-16:LRA=9:TP=-2','-ar','48000','-b:a','96k',n+'.mp4')
(out/'Narration.md').write_text(text)
if '--render' in sys.argv:
 (clips/'files.txt').write_text(''.join(f"file '{n:02}.mp4'\n" for n in range(1,16)))
 final=out/'ExamLens_Narrated_Demo.mp4'
 run('-f','concat','-safe','0','-i','files.txt','-c','copy','-movflags','+faststart',final)
 print(duration(final))
