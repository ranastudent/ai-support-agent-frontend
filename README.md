# AI Support Agent: Frontend

Dashboard and chat widget for a support agent that answers customers from a business's own documents.

**Status: complete.** A business signs up, uploads documents, and puts a chat on its website with one script tag. The chat answers from the documents and shows the quote behind each answer. Customers check an order or leave a ticket through small forms that the AI does not see. The same agent answers in Telegram and Messenger. The owner answers customers in the same chat, teaches the agent what it did not know, and reads reports with the ratings of customers. A team can help: support staff and managers get their own login, and see only what their role allows.

[![A guide: put the agent on your website and use it every day](public/guide.jpg)](https://ai-support-agent-web.onrender.com/#tour)

- Try the chat: https://ai-support-agent-web.onrender.com/shop.html
- Watch the guide (two minutes, English voice and subtitles): from a new account to the chat on your own website, and the daily work: https://ai-support-agent-web.onrender.com/#tour
- **Android app (APK):** https://ai-support-agent-web.onrender.com/download/ai-support-agent.apk
- Backend: https://github.com/ranastudent/ai-support-agent-backend
- Live site: https://ai-support-agent-web.onrender.com

The free server sleeps when nobody uses it, so the first answer of the day can take about a minute.

## The app: PWA and APK

This frontend is also a Progressive Web App (PWA), so the dashboard works like an app on a phone or a computer: an icon, the full screen, tabs at the bottom, a start without internet, and notifications when a customer needs a person.

| Way         | How                                                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PWA         | Open https://ai-support-agent-web.onrender.com in Chrome or Edge and press "Install the app". On an iPhone: Safari, Share, "Add to Home Screen".                                         |
| Android APK | [Download ai-support-agent.apk](https://ai-support-agent-web.onrender.com/download/ai-support-agent.apk) (1 MB, Android 7 or newer) and open it. Android asks once to allow this source. |

The APK shows the same live site, so both always have the newest version. How it is built: [android/README.md](android/README.md).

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
- A customer can speak Bengali or English instead of typing. Each word appears in the text box while they speak: the browser sends the sound straight to Google with a key that works once (`src/chat/live.ts`). The recording can also be sent as a voice message, and it corrects the live words at the end, because they sometimes miss the last one. The microphone needs HTTPS and a browser with `MediaRecorder`.
- A customer can send a picture. The browser makes it smaller first, which also removes the place where it was taken (`src/chat/picture.ts`).
- A customer can order in the chat and pay in cash on delivery. Telegram and Messenger cannot show a form, so their customers fill in the same one at `/order.html`.
- The free server sleeps. `embed.js` wakes it as soon as the website opens, and the chat says that this is a free version, counts the seconds and opens by itself.
- The owner can answer a customer in the chat. Both sides look for new messages every few seconds while the page is visible (`src/ui/usePolling.ts`), because the free server cannot keep connections open.
- Orders and products come in and go out as CSV files. The page shows what would change before anything is saved (`src/csv`).
- The owner invites a person with a link that works once (`src/team`). The secret is after the `#` of the address, so no server log holds it. The dashboard hides what a role may not do, and the API refuses it.
- `/privacy` says in English and Bengali what is stored, and how to delete it. An owner downloads or deletes everything on the page "Your data".
- The dashboard can be installed on a phone (`src/pwa`). The build writes `sw.js` with the names of all files that the dashboard needs, so the app opens without internet. Answers of the API are never kept on the device.
- `/shop.html` is the page of an invented tea shop with a live chat. Its business is created by `npm run demo` in the backend repo.
- The site, the dashboard and the chat have a light and a dark theme, each with its own design. The page follows the device until the person uses the switch (`src/theme/boot.js`). In the chat, `data-theme="light"` or `"dark"` in the script tag fixes one. A website with its own switch sends `new CustomEvent('ai-support-agent:theme', { detail: 'dark' })`.
- The website can suggest a question: `document.dispatchEvent(new CustomEvent('ai-support-agent:ask', { detail: 'Do you deliver?' }))` opens the chat with the text in the box. The visitor decides whether to send it.
- `/try.html` is a plain page for trying the chat before it goes on a real website.
- The start page shows saved replies of the live agent. It does not ask the AI, so it works for every visitor. The guide (`public/guide.mp4`, subtitles in `public/guide.vtt`) is a recording of the live site with an invented shop. Its voice is made with the open model Kokoro (Apache 2.0).

## Deployment

Render static site, deployed from `main` after CI passes. `VITE_GOOGLE_CLIENT_ID` is read during the build. Without it, the site has no Google button.

The site serves the API under its own address: Render forwards `/api/*` to the backend, and `npm run dev` does the same on your computer. The login cookie then belongs to this site, so browsers that block third-party cookies still accept it.
