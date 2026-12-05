# BriefReady

BriefReady turns a client request into a draft review, brief, deliverables checklist and prioritized questions. Confirmed and unclear points must have a quote verified against the original request; unsupported points are dropped. The draft generator copies only verified confirmed quotes, never model-authored summaries. Drafts can be edited, copied, printed or downloaded.

## Running locally

Install dependencies with `pnpm install --frozen-lockfile`, then run `pnpm dev`. Run the verifier and rules tests with `pnpm test`.

## Architecture

- `lib/rules.ts`: deterministic project type, ambiguity, quantity, date and budget detection.
- `lib/packs.ts`: typed decision packs and their prioritized questions.
- `lib/verifier.ts`: case- and whitespace-insensitive quote checks and safe highlight offsets.
- `lib/analysis.ts`: verifies and deduplicates points, computes missing decisions, and builds draft outputs.
- `app/api/analyse/route.ts`: validates input, applies a best-effort in-memory rate limit, makes at most one AI call, and falls back to rules only.
- `test-set/requests.txt`: ten initial sample requests.

## AI configuration and privacy

The optional AI layer uses Vercel AI Gateway with `openai/gpt-5.4-mini` by default. Set the server-side `BRIEFREADY_AI_MODEL` environment variable to another supported `provider/model` ID to change it. Gateway authentication is automatically supplied in supported Vercel environments. Outside those environments, configure Gateway authentication according to the AI SDK documentation; no key is exposed to the browser. If the model, credentials, or network are unavailable, analysis falls back to rules only.

Analysing sends the request to the application server and, if available, the AI model provider. Nothing is sent to the client on your behalf. Drafts are saved in the browser's localStorage and can be removed with Clear all. Do not paste secrets or sensitive personal data. The server does not intentionally log request text.

## Review and editing

Rules recognize feature phrases and common customer, client, user, and student audiences. Vague language is grouped with the relevant field when possible, and each field has one prioritized clarification question. The review displays quote verification counts; the count includes all candidate quotes, including rejected ones, and verification only establishes that the text appears in the request. The rules-only badge offers an AI-only retry that preserves edits. Confirmed project types and features populate the deliverables checklist. The brief and its export follow the selected decision pack, while edits to fields not currently shown are retained when switching packs. Copy and clear notices dismiss automatically.

## Known limits

Quote verification checks that words exist, not whether the model interpreted their context correctly. Review every point against its source before relying on it; an exact quote can still be misleading. Rules do not understand every date, negation or phrasing, and rules-only mode can miss explicit details. Project-type detection is heuristic and can be overridden. Edited fields are user-authored and are not verified. The in-memory rate limiter is per process, can reset on restart, and is not a distributed abuse-prevention system. Browser storage can be cleared by the browser or unavailable in private browsing. The disabled client reply panel is a placeholder.
