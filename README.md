# Orbit — Recruitment Workspace

Orbit is a React/Vite recruitment workspace with a separate Express/MongoDB API. The frontend signs in to the API and uses the authenticated backend for candidates, opportunities, recruiters, matching, resume workflows, outreach, Gmail reply sync, follow-ups, settings, and analytics.

## Requirements

- Node.js 20.16+
- npm

## Getting started

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run lint` | Lint the application source |

## Full-stack setup

The repository contains a React/Vite frontend and an independent Express backend.

### Backend

```bash
cd backend
npm install
copy .env.example .env
npm run dev
```

The backend starts at `http://localhost:5000`. Configure `MONGODB_URI`, a strong `JWT_SECRET`, and `GROQ_API_KEY` in `backend/.env`. Gmail SMTP and OAuth settings are optional until you use sending or inbox sync.

### Frontend

```bash
npm install
npm run dev
```

The frontend starts at `http://localhost:5173` and calls `http://localhost:5000/api` by default. Set `VITE_API_URL` in the root `.env` only if the backend uses another URL. Sign in with an existing backend account or create one from the sign-in screen; data is scoped to that account.

The UI supports candidate and recruiter management, job creation and CSV import, exact-skill matching, AI job analysis and outreach drafts, resume upload/customization/download, approved email sending, follow-up scheduling, inbox reply sync, settings, and live analytics. Resume uploads accept readable PDF/DOCX files up to 10 MB. Email sending and follow-up sending require explicit approval in the UI.

### API status

- `GET /api/health` reports database, Groq, and SMTP configuration status.
- Authentication is provided by `POST /api/auth/register` and `POST /api/auth/login`.
- A MongoDB connection is required for persistent CRUD operations.
- Groq features require `GROQ_API_KEY`. The default model is `openai/gpt-oss-20b`; set `GROQ_MODEL` to another model available to your Groq key if needed.
- Import `Postman_Orbit.postman_collection.json` and `Postman_Orbit.postman_environment.json` into Postman.
- Select **Orbit Local** as the active environment.
- Job discovery supports `search`, `role`, `location`, `skill`, `jobType`, `c2c`, `postedAfter`, and `postedBefore` query parameters.
- Candidate-job matching is available under `/api/matching`; scores are based on exact required-skill overlap.
- Gmail reply sync only checks Inbox messages from known recruiters that reference a sent message ID. It stores reply metadata/snippets, not full unrelated email content.
- Resume customization uses Groq when configured and filters suggested skills to candidate-recorded skills found in extracted resume text. Treat every generated resume as a draft requiring human review.
- Email and follow-up sending use Nodemailer with Gmail OAuth2 credentials (`EMAIL_USER`, `CLIENT_ID`, `CLIENT_SECRET`, and `REFRESH_TOKEN`) and require explicit approval.
- Gmail reply sync uses the same OAuth2 credentials. The OAuth callback returns a refresh token once for local `.env` setup.
- Configure the exact `GMAIL_REDIRECT_URI` in the Google Cloud OAuth client. The callback URL is `http://localhost:5000/api/emails/gmail/callback`.
- For OAuth setup, put `EMAIL_USER`, `CLIENT_ID`, and `CLIENT_SECRET` in `backend/.env`, call `GET /api/emails/gmail/auth-url` while logged in, authorize the account, then copy the returned token to `REFRESH_TOKEN` in `backend/.env` and restart the API. Keep all four values private.
- Register/login in Postman first. Its collection saves the bearer token and resource IDs automatically into the selected **Orbit Local** environment.
- Main endpoints: `/api/jobs`, `/api/recruiters`, `/api/matching`, `/api/ai`, `/api/resume`, `/api/emails`, `/api/followups`, `/api/analytics/dashboard`, and `/api/settings`.
