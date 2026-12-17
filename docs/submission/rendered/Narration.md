# ExamLens AI demonstration

Synthetic narration using Flite SLT. The microphone sample is synthetic.

## 0:00 · The problem

Exam Lens helps computer science students decide what to practice from a pile of past papers. Imagine finding the same idea in two exams, asked in different words. Can you explain it aloud, as well as recognize it on paper? This recording uses a synthetic English narrator.

## 0:19 · Account access

Here is the registration form on the live Vercel site. Credentials stay off screen. Atlas rejected the database login during verification. The signed in walkthrough therefore uses the same application locally, with test storage and real models. The hosted inference service was tested separately.

## 0:39 · Organize a subject

Start by creating a subject. A subject keeps the papers, topics and practice questions together. If you have a syllabus, enter the topics you want to emphasize. Here we will leave that optional field empty and use the paper itself.

## 0:56 · Upload and validation

We will try an invalid file first. Even though its name ends in P D F, the application checks the actual file header. Now select the original five question worksheet included with the project. The service reads the text, separates numbered items and preserves page references for review.

## 1:15 · Read the evidence

Two questions ask about deadlock. Both belong to operating systems. This bar represents two out of five questions. Mini L M compares the meaning of different wordings. Repetition is evidence about these papers only. It cannot tell us what will appear on the next exam.

## 1:33 · Verify a reference

The question bank shows related questions together. Check the extracted text and open the editor. The student supplies a verified answer before grading. Here we enter four necessary conditions for deadlock. The system will compare the response against that reference, instead of guessing an answer key from the question.

## 1:53 · Written practice

Now try the first question in writing. This answer gives three conditions. Compare it with the reference. What is missing? No preemption. Notice the review warning. A classifier can miss a valid phrase, or overlook a gap. The useful next step is to check the answer and practice the missing idea.

## 2:13 · Spoken viva

For the oral session we select a question about stacks. The browser recorder is receiving a synthetic microphone sample. Whisper turns audio into editable text. Technical words can be misheard, so the student checks the transcript and rephrases it before sending. Now the next question excludes the one just answered. Typing also works without a microphone.

## 2:37 · History and priorities

The dashboard now shows both attempts. Open history to revisit feedback and compare the original answer with the saved reference. Performance can change revision priorities. Uncertain answers flagged for review are excluded from the weakness calculation, so a questionable grade does not automatically change the study plan.

## 2:58 · Restricted administration

The administrator sees anonymous totals for accounts, usage and feedback, plus the model versions. An administrator can publish a question with its subject, citation and checked answer. An ordinary account was denied access to these operations. The dashboard keeps personal papers and answers private.

## 3:19 · System architecture

The Next J S server checks the session and validates requests. A private Fast A P I service loads the trained models. Moving speech recognition to its own service solved a deployment size limit. The production inference tests included actual document extraction, similarity, grading and speech.

## 3:40 · Measured performance

Topic classification reached eighty nine point one five percent macro F one. The original answer grader reached forty five point nine seven percent on unseen questions. On validation, the fine tuned transformer scored below the baseline. That is why we retained the existing model and require students to check the reference.

## 4:02 · Limits and next steps

This prototype connects past paper analysis with targeted practice. Before submission, database access and production account testing must be completed. A student study should measure where feedback helps and where it confuses. The documentation includes real test records, model limitations and an original sample paper.
