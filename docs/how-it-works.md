# How the frontend works

[Back to the README](../README.md)

## The widget on a website

- `public/embed.js` adds a round button. A click opens `widget.html` in a frame, so the chat and the website cannot touch each other's styles or data.
- The key is public. The owner can limit the chat to certain websites on the "Chat widget" page.
- The chat continues after a page reload for 24 hours. A browser that forbids storage inside a frame starts a new chat instead.
- The free server sleeps. `embed.js` wakes it as soon as the website opens, and the chat says that this is a free version, counts the seconds and opens by itself.
- The site and the dashboard ring the same alarm when they open (`src/wake`). While the server sleeps, a tiger cub sleeps next to an alarm clock with a countdown of 60 seconds. It wakes up with the server, and the page behind it loads its data without a reload.
- `/chat`, the start page and `/about` have the live chat of the demo shop in the page (`src/try`), for a visitor without an account or a website. It opens the same `/widget.html` frame as `embed.js`, and it makes no chat before the visitor presses a button. Its key in `src/try/demo-shop.ts` must match `shop.html`; a test checks that.
- `/shop.html` is the page of an invented tea shop with a live chat. Its business is created by `npm run demo` in the backend repo.
- The website can suggest a question: `document.dispatchEvent(new CustomEvent('ai-support-agent:ask', { detail: 'Do you deliver?' }))` opens the chat with the text in the box. The visitor decides whether to send it.
- `/try.html` is a plain page for trying the chat before it goes on a real website.

## What customers can do in the chat

- A customer can speak Bengali or English instead of typing. Each word appears in the text box while they speak: the browser sends the sound straight to Google with a key that works once (`src/chat/live.ts`). The recording can also be sent as a voice message, and it corrects the live words at the end, because they sometimes miss the last one. The microphone needs HTTPS and a browser with `MediaRecorder`.
- A customer can send a picture. The browser makes it smaller first, which also removes the place where it was taken (`src/chat/picture.ts`).
- A customer can order in the chat and pay in cash on delivery. Telegram and Messenger cannot show a form, so their customers fill in the same one at `/order.html`.

## Dashboard

- The owner can answer a customer in the chat. Both sides look for new messages every few seconds while the page is visible (`src/ui/usePolling.ts`), because the free server cannot keep connections open.
- Orders and products come in and go out as CSV files. The page shows what would change before anything is saved (`src/csv`).
- The owner invites a person with a link that works once (`src/team`). The secret is after the `#` of the address, so no server log holds it. The dashboard hides what a role may not do, and the API refuses it.
- `/privacy` says in English and Bengali what is stored, and how to delete it. An owner downloads or deletes everything on the page "Your data".
- The dashboard can be installed on a phone (`src/pwa`). The build writes `sw.js` with the names of all files that the dashboard needs, so the app opens without internet. Answers of the API are never kept on the device.

## Themes and start page

- The site, the dashboard and the chat have a light and a dark theme, each with its own design. The page follows the device until the person uses the switch (`src/theme/boot.js`). In the chat, `data-theme="light"` or `"dark"` in the script tag fixes one. A website with its own switch sends `new CustomEvent('ai-support-agent:theme', { detail: 'dark' })`.
- The start page shows saved replies of the live agent. It does not ask the AI, so it works for every visitor. The guide (`public/guide.mp4`, subtitles in `public/guide.vtt`) is a recording of the live site with an invented shop. Its voice is made with the open model Kokoro (Apache 2.0).
