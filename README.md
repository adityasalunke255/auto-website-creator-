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
- `POST /api/agents` → **AI Council 4-agent orchestrator** (see AI Council section)
- `GET /api/images?q=&count=` → stock images with credit
- `POST /api/contact` → relay to SendGrid/Mailgun or GitHub Issues fallback
- `POST /api/pinecone/upsert` → Memory AGENT JSON { namespace, item_id, metadata, embedding_sample }
- `POST /api/pinecone/query` → nearest manifests
- `POST /api/deploy` → commit files to GitHub and trigger Vercel deploy
- `POST /api/proxy?provider=openai` → backend-signed OpenAI call (no keys in frontend)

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

## AI Council (Phase-2 Feature)

The AI Council is a 4-agent collaborative system that automatically generates websites through structured debate:

### API Contract: `POST /api/agents`
```json
{
  "user_id": "local",
  "prompt": "Modern SaaS landing page with pricing tiers",
  "formFields": {
    "business_name": "Acme Corp",
    "industry": "SaaS", 
    "tone": "Professional",
    "color": "#5B8DEF"
  },
  "options": { "rounds": 1 }
}
```

### Response Format
```json
{
  "ok": true,
  "decision_summary": "Generated professional SaaS site for Acme Corp through 4-agent collaboration",
  "conversation": [
    {
      "role": "Researcher",
      "emoji": "📊",
      "message": "SaaS sites need clear navigation — Users expect: hero, features, pricing sections. Q: Should we prioritize lead generation?",
      "round": 1,
      "timestamp": "2024-01-01T00:00:00.000Z"
    }
  ],
  "site_manifest": {
    "project": { "title": "Acme Corp", "industry": "SaaS", "tone": "Professional" },
    "sitemap": ["home", "about", "pricing", "contact"],
    "content": { "hero": { "headline": "Acme Corp", "subheadline": "..." } },
    "design": { "tokens": { "primary": "#5B8DEF" } },
    "reviewer_issues": []
  },
  "draftFiles": {
    "index.html": "<!DOCTYPE html>...",
    "assets/css/styles.css": ":root { --primary: #5B8DEF; }..."
  },
  "saved": {
    "local_path": "drafts/local/2024-01-01T00-00-00-000Z.json",
    "pinecone": false
  }
}
```

### Agent Roles & Weights
- **Researcher** (12%): Analyzes user needs, suggests site structure
- **Copywriter** (30%): Creates headlines, copy, messaging
- **Designer** (28%): Defines layout, visual design, CSS tokens
- **Critic** (30%): Identifies accessibility/UX issues, has veto power for P0 problems

### Local Memory
- Drafts saved to `drafts/{user_id}/{timestamp}.json`
- Optional Pinecone vector storage if `PINECONE_*` env vars configured
- Preserves full conversation, manifest, and generated files

### Mock Mode
Set `MOCK_EXTERNAL=1` for deterministic responses without external API calls.

## Local testing
- Static preview: open `index.html` or serve with any static server.
- Zero-dependency dev: `node server.js` (includes AI Council)
- Serverless unit smoke tests:
  - `node tests/smoke.test.js` (legacy generator)
  - `node tests/test_agents.smoke.js` (AI Council)
- CI runs Pa11y and Lighthouse against a local static server.

## Provisioning
- Pinecone: create an index; set upsert/query endpoint URLs and API key.
- Vercel: import repo, set env vars; project name used by `/api/deploy`.
- GitHub: create a repo and token with contents:write and pull_requests scopes.

## Accessibility & Performance
- Semantic landmarks, reduced-motion support, section reveals with IntersectionObserver.
- See `/tests` for basic checks and budget.
