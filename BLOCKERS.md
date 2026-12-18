# Remaining dependencies · 18 December 2026

**Current access** The Owner and one new private student account have access following the 18 December reset. Registration is paused and all previous evaluator credentials are invalid. Earlier test evidence predates this reset.


- **Atlas recovered.** The sensitive Vercel binding works. Personal Vault still needs synchronization after rotation. Preserve the working production setting. Review pre-existing unrestricted IP access before broader use. Restrict to approved egress addresses when available. Revoke temporary Atlas management access after handoff.
- **Repository** An unauthenticated request returned 200 with GitHub public visibility metadata on 18 December 2026. Existing author metadata may be visible. No visibility setting was changed by this agent.
- **Google** The official form opened and all fields were inspected. Drive redirects to Google sign-in. With an authorized account, upload the report and demo, grant anyone with the link Viewer access and verify both files signed out. The restricted environment draft was saved for review. The student submits the form personally.
- **Academic evidence** Instructor sign-off, original interviews, five observed student sessions and physical device/network tests remain unverified. The student must review the AI assistance declaration and be able to explain and change the implementation.

- **Owner** Production OWNER_ACCOUNT_ID bound privately to the holder-supplied profile, distinct from both evaluators. Vercel READY, /owner HTTP 200. Both evaluators signed in and received 403 from GET /api/owner. Holder must confirm dashboard access in their own session and should enable an authenticator. Email ownership unverified.
- **Generation** Groq Free verified on production. Gemini disabled after HTTP 403. OpenRouter requires the private OPENROUTER_API_KEY binding and access to openrouter.ai (proxy CONNECT 403). No paid fallback.
- **Authentication** Google OAuth, verified transactional sender and real registration and recovery delivery tests remain pending. See docs/operations.md.
