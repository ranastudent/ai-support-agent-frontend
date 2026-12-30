# AI Support Agent: Frontend

Dashboard and chat widget for a support agent that answers customers from a business's own documents.

**Status: phase 5 of 8.** A business signs up, uploads documents, and puts a chat on its website with one script tag. The chat answers from the documents and shows the quote behind each answer. Customers check an order or leave a ticket through small forms that the AI does not see. The owner has pages for conversations, tickets, orders and usage.

- Backend: https://github.com/ranastudent/ai-support-agent-backend
- Live site: https://ai-support-agent-web.onrender.com

## Stack

React, React Router, TypeScript, Vite, Vitest and Testing Library. The fonts are Baloo Da 2 and Hind Siliguri, which cover Latin and Bengali.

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

## The chat widget

```html
<script
  async
  src="https://ai-support-agent-web.onrender.com/embed.js"
  data-key="w_..."
  data-color="#c2136b"
></script>
```

- `public/embed.js` adds a round button. A click opens `widget.html` in a frame, so the chat and the website cannot touch each other's styles or data.
- The key is public. The owner can limit the chat to certain websites on the "Chat widget" page.
- The chat continues after a page reload for 24 hours. A browser that forbids storage inside a frame starts a new chat instead.
- `/shop.html` is the page of an invented tea shop with a live chat. Its business is created by `npm run demo` in the backend repo.
- The website can suggest a question: `document.dispatchEvent(new CustomEvent('ai-support-agent:ask', { detail: 'Do you deliver?' }))` opens the chat with the text in the box. The visitor decides whether to send it.
- `/try.html` is a plain page for trying the chat before it goes on a real website.
- The start page shows saved replies of the live agent. It does not ask the AI, so it works for every visitor.

## Deployment

Render static site, deployed from `main` after CI passes. `VITE_GOOGLE_CLIENT_ID` is read during the build. Without it, the site has no Google button.

The site serves the API under its own address: Render forwards `/api/*` to the backend, and `npm run dev` does the same on your computer. The login cookie then belongs to this site, so browsers that block third-party cookies still accept it.
