# Durable-style Site Generator (Static + Vanilla JS)

![CI](https://img.shields.io/github/actions/workflow/status/OWNER/REPO/ci.yml?label=CI)

Production-ready static site with vanilla JS and Vercel serverless proxies. Keys never exposed to frontend.

## Structure
- `index.html` plus pages in `/templates`, `/editor`, `/pricing`, `/about`, `/contact`
- Assets in `/assets` (CSS/JS)
- Serverless functions in `/api` (Vercel)
- `vercel.json` for routing
- Tests in `/tests`

## Local preview
Open `index.html` directly or serve statically. Serverless APIs require Vercel.

## Deploy
1. Create GitHub repo and push files.
2. Import to Vercel (Framework: Other). Set Environment Variables:
   - See Environment Variables below.
3. Deploy. Static pages will use `/api/*` for secure calls.

## Security
- Never put API keys in frontend or `.env` committed files.
- Configure keys in Vercel Project Settings → Environment Variables.

## Endpoints
- `POST /api/generate-copy` → { headline, subheadline, bullets[] }
- `GET /api/images?q=&count=` → stock images with credit
- `POST /api/contact` → relay to SendGrid/Mailgun or GitHub Issues fallback
- `POST /api/pinecone/upsert` → Memory AGENT JSON { namespace, item_id, metadata, embedding_sample }
- `POST /api/pinecone/query` → nearest manifests
- `POST /api/deploy` → commit files to GitHub and trigger Vercel deploy
- `POST /api/proxy/openai` → backend-signed OpenAI call (no keys in frontend)

## Environment Variables
See `.env.example` for a complete list. Set these in Vercel Project Settings:

- OPENAI_API_KEY
- EMBEDDING_MODEL (default text-embedding-3-small)
- EMBEDDING_PROVIDER=openai
- UNSPLASH_ACCESS_KEY, PEXELS_API_KEY (optional)
- PINECONE_API_KEY, PINECONE_UPSERT_URL, PINECONE_QUERY_URL
- GITHUB_TOKEN
- VERCEL_TOKEN, VERCEL_TEAM_ID (optional)
- CONTACT_PROVIDER=sendgrid|mailgun|github
- SENDGRID_KEY or MAILGUN_KEY (+ MAILGUN_DOMAIN)
- CONTACT_GITHUB_REPO=owner/repo, CONTACT_TO=email (optional)
- SENTRY_DSN (optional)
- RATE_LIMIT_SECRET_SALT, ALLOWED_ORIGINS
- MOCK_EXTERNAL=1 (for local mocks)

## Local testing
- Static preview: open `index.html` or serve with any static server.
- Serverless unit smoke tests:
  - `node tests/smoke.test.js` (uses MOCK_EXTERNAL=1)
- CI runs Pa11y and Lighthouse against a local static server.

## Provisioning
- Pinecone: create an index; set upsert/query endpoint URLs and API key.
- Vercel: import repo, set env vars; project name used by `/api/deploy`.
- GitHub: create a repo and token with contents:write and pull_requests scopes.

## Accessibility & Performance
- Semantic landmarks, reduced-motion support, section reveals with IntersectionObserver.
- See `/tests` for basic checks and budget.
