# AI Support Agent: Frontend

Dashboard and chat widget for a support agent that answers customers from a business's own documents.

**Status: phase 3 of 8.** A business can sign up, log in and manage its documents: upload, see the status, retry and delete. Signup and login also work with Google when it is set up. The answers and the chat widget are not built yet.

- Backend: https://github.com/ranastudent/ai-support-agent-backend
- Live site: https://ai-support-agent-web.onrender.com

## Stack

React, React Router, TypeScript, Vite, Vitest and Testing Library.

## Run it locally

You need Node.js 24 and the backend running at http://localhost:4000.

1. `npm install`
2. Optional: copy `.env.example` to `.env` and set `VITE_GOOGLE_CLIENT_ID` to show the Google button. The client must list `http://localhost:5173` and `http://localhost` as authorized JavaScript origins.
3. `npm run dev` starts the site at http://localhost:5173.

## Commands

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run lint`      | Code rules and formatting                  |
| `npm run typecheck` | TypeScript check                           |
| `npm test`          | Component tests with a fake API            |
| `npm run build`     | Builds the site into `dist/`               |
| `npm run api:types` | Rebuilds the API types from `openapi.json` |

`openapi.json` is a copy of the file with the same name in the backend repo. CI fails when the generated types do not match it.

## Deployment

Render static site, deployed from `main` after CI passes. `VITE_GOOGLE_CLIENT_ID` is read during the build. Without it, the site has no Google button.

The site serves the API under its own address: Render forwards `/api/*` to the backend, and `npm run dev` does the same on your computer. The login cookie then belongs to this site, so browsers that block third-party cookies still accept it.
