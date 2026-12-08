# BIJUKA AI setup (Cloudflare Pages)

The SCARE CROW browser interface and Pages Function are committed on this development branch. The public site is not changed by these commits.

## What is included

- `functions/api/chat.js`: server-side endpoint at `/api/chat`.
- `index.html`: free-text and speech-recognition questions are sent to that endpoint; answers are displayed and read aloud when browser speech is available.
- Hindi, English, and Chhattisgarhi language selection is retained.
- If the AI service is not configured or temporarily unavailable, the interface falls back to the existing limited offline guidance.

## Required Cloudflare account setup

Before AI answers can work, the Cloudflare Pages project must have a Workers AI binding:

1. Open Cloudflare Dashboard → Workers & Pages → select the SCARE CROW Pages project.
2. Open Settings → Functions → Bindings (the exact menu label may vary).
3. Add a Workers AI binding with the variable name exactly `AI`.
4. Save the binding for the Preview environment first.
5. Redeploy the Preview deployment and test it before considering Production.

Cloudflare documentation: https://developers.cloudflare.com/pages/functions/bindings/

**Cost notice:** Cloudflare states that Workers AI usage incurs usage charges, including when invoked during local development. Review current pricing, usage limits, and account billing before enabling the binding. Do not add an API key or billing secret to browser code or this repository.

## Test checklist

- Ask a simple Hindi question and verify that the answer matches the question.
- Repeat in English and Chhattisgarhi.
- Test microphone transcription and typed questions separately.
- Confirm the answer is readable and the Listen button speaks it.
- Test an unrelated question and confirm BIJUKA admits uncertainty instead of inventing facts.
- Test with the AI binding unavailable; the existing offline guidance should remain available.
- Do not describe this as a verified government service, emergency dispatch service, medical diagnosis, or guaranteed fix.

## Deployment boundary

Do not merge this draft PR or change the production Pages deployment until preview tests pass and the account owner has reviewed any AI usage charges. The separate SAKHI AI GPM project is not part of this repository or change.
