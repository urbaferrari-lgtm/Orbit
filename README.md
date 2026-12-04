# Orbit — Recruitment Workspace

A responsive C2C recruitment dashboard prototype with a dark UI and mock data. It includes an overview dashboard, candidate management, job discovery, recruiter tracking, resume studio, campaigns, follow-ups, reply tracking, analytics, and settings.

## Requirements

- Node.js 18+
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

## Prototype notes

- Dashboard and workspace pages use sample data defined in `src/App.jsx`.
- Adding a candidate and filtering lists work in the browser, but changes are kept in memory and reset on reload.
- Backend APIs, database persistence, authentication, Gmail, and AI integrations are not connected.
