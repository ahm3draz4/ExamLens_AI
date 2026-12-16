# Open dependencies

1. The current cloud policy blocks three model transfer hosts and two verification hosts. The saved restricted draft adds www.googleapis.com for Kaggle, hf-hub-lfs-us-east-1.s3-accelerate.amazonaws.com and us.aws.cdn.hf.co for Hugging Face, plus examlens-ai.vercel.app and examlens-ai-grader.vercel.app. Apply it to this chat, then verify before publishing. The editor is the only available way to apply these grants.
2. Cloudinary reports HTTP 401 with an API secret mismatch. Correct the existing vault binding for the same product environment. No credentials should be pasted in chat. Verify ping before binding credentials as sensitive settings on Vercel and redeploying.
3. MongoDB Atlas SRV lookup timed out here. Verify supported SRV DNS, TLS and a permitted route from the intended runtime. Verify the deployed account flow separately. Do not open access to the entire internet.
4. Require real instructor approval, participant evidence, a viewable narrated live demo and an evaluator account delivered privately. Keep secrets out of Git despite the checklist wording. Confirm the handoff method with the instructor.
