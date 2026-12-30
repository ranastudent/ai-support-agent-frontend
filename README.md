# AI Support Agent: Frontend

Dashboard and chat widget for a support agent that answers customers from a business's own documents.

**Status: phase 1 of 8.** There is one page, which shows whether the API and database are working. The dashboard and the chat widget are not built yet.

- Backend: https://github.com/ranastudent/ai-support-agent-backend
- Live site: https://ai-support-agent-web.onrender.com

## Stack

React, TypeScript, Vite, Vitest and Testing Library.

## Run it locally

You need Node.js 24 and the backend running at http://localhost:4000.

1. `npm install`
2. Copy `.env.example` to `.env`.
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

Render static site, deployed from `main` after CI passes. `VITE_API_URL` is set in Render and is visible to every visitor, so it must never hold a secret.
