# AI Support Agent: Frontend

[![CI](https://github.com/ranastudent/ai-support-agent-frontend/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ranastudent/ai-support-agent-frontend/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript 5.9](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Node.js 24](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

The dashboard, website chat widget and Android app of a support agent for small businesses. A business uploads its documents and adds the chat to its website with one script tag. The agent answers customers from those documents, in English or Bengali, and shows the quote behind each answer.

**[Live site](https://ai-support-agent-web.onrender.com)** · **[Chat in the demo shop](https://ai-support-agent-web.onrender.com/shop.html)** · [Android app (APK)](https://ai-support-agent-web.onrender.com/download/ai-support-agent.apk) · [Backend repository](https://github.com/ranastudent/ai-support-agent-backend)

[![Watch the two-minute guide: put the agent on your website and use it every day](public/guide.jpg)](https://ai-support-agent-web.onrender.com/#tour)

The picture opens the guide: from a new account to the chat on your own website, and the daily work, with an English voice and subtitles.

> The demo runs on a free server that sleeps when idle, so the first answer can take about a minute.

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Run it on your own computer](#run-it-on-your-own-computer)
- [Environment variables](#environment-variables)
- [Commands](#commands)
- [Add the chat to a website](#add-the-chat-to-a-website)
- [Install the app: PWA and APK](#install-the-app-pwa-and-apk)
- [Pages](#pages)
- [Project structure](#project-structure)
- [Testing and CI](#testing-and-ci)
- [Deployment](#deployment)
- [Documentation](#documentation)
- [License](#license)
- [Author](#author)

## Features

**Chat widget**

- One script tag adds it to any website, inside a frame that keeps styles and data apart.
- Shows the document and the quote behind each answer.
- Customers can type, speak or send a picture. Spoken words appear while they talk.
- Forms for checking an order, ordering with cash on delivery, and leaving a ticket. The contact typed into the order check and the ticket is not shown to the AI.
- Customers can rate the chat and delete it.

**Dashboard**

- Documents, products, orders, tickets and conversations on their own pages.
- The owner answers customers in the same chat, and teaches the agent what it did not know.
- Reports with customer ratings, and the usage of each day.
- Connects a Telegram bot or a Facebook Page.
- Team logins for managers and support staff, who see only what their role allows.
- Orders and products in and out as CSV files, with a preview before anything is saved.

**App and design**

- Installs as a Progressive Web App (PWA) or as an Android APK, and opens without internet.
- Notifications when a customer needs a person.
- A light and a dark theme, each with its own design.

## Screenshots

|                            Light                            |                           Dark                            |
| :---------------------------------------------------------: | :-------------------------------------------------------: |
|      ![Start page, light](docs/images/home-light.jpg)       |      ![Start page, dark](docs/images/home-dark.jpg)       |
| ![Chat in the demo shop, light](docs/images/chat-light.jpg) | ![Chat in the demo shop, dark](docs/images/chat-dark.jpg) |

|                  Documents                   |                 Orders                 |
| :------------------------------------------: | :------------------------------------: |
| ![Documents page](docs/images/documents.jpg) | ![Orders page](docs/images/orders.jpg) |

On a phone, in the dark theme:

<img src="docs/images/phone-dark.jpg" alt="Orders page on a phone, dark" width="260">

## Tech stack

| Area    | Used here                                                        |
| ------- | ---------------------------------------------------------------- |
| UI      | React 19, React Router, TypeScript, plain CSS                    |
| Build   | Vite                                                             |
| API     | Types generated from the backend's OpenAPI contract              |
| App     | Service worker, web push, and a Trusted Web Activity for Android |
| Tests   | Vitest, Testing Library                                          |
| Hosting | GitHub Actions, Render static site                               |

The fonts are Baloo Da 2 and Hind Siliguri, which cover Latin and Bengali.

## Run it on your own computer

This guide works on Windows, macOS and Linux. The website needs the [backend](https://github.com/ranastudent/ai-support-agent-backend) for accounts, documents and answers, so set that up first.

### What you need

- [Git](https://git-scm.com/downloads), to download the code.
- [Node.js 24](https://nodejs.org). Check it with `node -v`, which must start with `v24`.
- The backend, running at http://localhost:4000. Its [step-by-step guide](https://github.com/ranastudent/ai-support-agent-backend#run-it-on-your-own-computer) covers the database and the AI key.

### 1. Start the backend

Follow the backend guide until http://localhost:4000/api/v1/status shows `"status":"ok"`. Leave that terminal open.

### 2. Get the frontend and start it

Open a **second** terminal (on Windows: PowerShell) in the folder where you keep your projects. Skip the first command if you already downloaded the frontend with the backend guide.

```sh
git clone https://github.com/ranastudent/ai-support-agent-frontend.git
cd ai-support-agent-frontend
npm ci
npm run dev
```

`npm ci` installs exactly the package versions that the project was tested with. The site is then at http://localhost:5173. No settings file is needed: the site sends `/api` to port 4000 by itself.

### 3. Try it

1. Open http://localhost:5173/signup and create an account. The email is not checked, so `owner@example.com` works.
2. Open **Documents**, upload a small TXT or PDF file, and wait until it says **Ready**.
3. Open **Chat widget**, press **Try it on a test page**, and ask the chat something from your file.

The demo shop at `/shop.html` belongs to the live site, so its chat does not work on your computer. Use the test page instead.

Press `Ctrl + C` in a terminal to stop that part. The next time, only `npm run dev` in both folders is needed.

### 4. Optional: login with Google

Create an OAuth client id in the Google Cloud Console, and put the same id into both `.env` files: `VITE_GOOGLE_CLIENT_ID` here, and `GOOGLE_CLIENT_ID` in the backend. Then start both again. See [Environment variables](#environment-variables).

### Get a newer version

```sh
git pull
npm ci
```

### If something does not work

| What you see                                         | What to do                                                                        |
| ---------------------------------------------------- | --------------------------------------------------------------------------------- |
| `Unsupported engine`, or odd errors while installing | Check `node -v`. The project needs Node.js 24                                     |
| PowerShell says that running scripts is disabled     | Use `npm.cmd` instead of `npm`, or use Command Prompt                             |
| The site opens, but signup or login fails            | Start the backend, and check http://localhost:4000/api/v1/status                  |
| The site opens at another port than 5173             | Port 5173 is in use. Stop the other program, because the backend expects this one |
| There is no Google button                            | That is normal without `VITE_GOOGLE_CLIENT_ID`. Use an email and a password       |

## Environment variables

| Variable                | Required | What it is for                                                                                                          |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| `VITE_GOOGLE_CLIENT_ID` | No       | Shows the Google button. Use the same id as `GOOGLE_CLIENT_ID` in the backend. It is public and is built into the site. |

To set it, copy `.env.example` to `.env`. The Google client must list `http://localhost:5173` and `http://localhost` as authorized JavaScript origins.

## Commands

| Command             | What it does                               |
| ------------------- | ------------------------------------------ |
| `npm run lint`      | Code rules and formatting                  |
| `npm run typecheck` | TypeScript check                           |
| `npm test`          | Component tests with a fake API            |
| `npm run build`     | Builds the site into `dist/`               |
| `npm run api:types` | Rebuilds the API types from `openapi.json` |

`openapi.json` is a copy of the file with the same name in the backend repo. CI fails when the generated types do not match it.

## Add the chat to a website

Copy the line from the page "Chat widget" in the dashboard, and paste it just above `</body>`:

```html
<script
  async
  src="https://ai-support-agent-web.onrender.com/embed.js"
  data-key="w_..."
  data-color="#c2136b"
></script>
```

`data-theme="light"` or `"dark"` fixes the theme. Without it, the chat follows the visitor's device. The key is public, and the owner can limit the chat to certain websites. More options are in [How the frontend works](docs/how-it-works.md).

## Install the app: PWA and APK

This frontend is also a Progressive Web App (PWA), so the dashboard works like an app on a phone or a computer: an icon, the full screen, tabs at the bottom, a start without internet, and notifications when a customer needs a person.

| Way         | How                                                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PWA         | Open https://ai-support-agent-web.onrender.com in Chrome or Edge and press "Install the app". On an iPhone: Safari, Share, "Add to Home Screen".                                         |
| Android APK | [Download ai-support-agent.apk](https://ai-support-agent-web.onrender.com/download/ai-support-agent.apk) (1 MB, Android 7 or newer) and open it. Android asks once to allow this source. |

The APK shows the same live site, so both always have the newest version. How it is built: [android/README.md](android/README.md).

## Pages

| Address                                                                           | Who can open it |
| --------------------------------------------------------------------------------- | --------------- |
| `/`, `/chat`, `/about`, `/privacy`, `/shop.html`, `/try.html`                     | Everyone        |
| `/signup`, `/login`                                                               | Visitors        |
| `/join`                                                                           | Invited people  |
| `/dashboard`, and `conversations`, `tickets`, `orders` under it                   | Support staff   |
| `documents`, `teach`, `widget`, `products`, `reports`, `usage` under `/dashboard` | Managers        |
| `channels`, `team`, `account` under `/dashboard`                                  | The owner       |

A manager can also open the pages of support staff, and the owner can open all of them. The API checks the role again for every request.

## Project structure

```
.
├── src/
│   ├── api/            Typed API client, and waking the free server
│   ├── auth/           Login, signup, Google and page guards
│   ├── chat/           The chat inside the widget: text, voice, pictures, forms
│   ├── home/           Start page
│   ├── dashboard/      Dashboard layout and overview
│   ├── conversations/, tickets/, orders/, order/
│   ├── documents/, teaching/, shop-settings/, csv/
│   ├── reports/, usage/, status/
│   ├── widget/, channels/, team/, account/
│   ├── privacy/, shop/
│   ├── pwa/            Service worker, install and notifications
│   ├── theme/          Light and dark theme
│   └── ui/             Shared components
├── public/             embed.js, icons, the guide video and the APK
├── android/            The Android app
├── docs/               Detailed documentation and screenshots
├── *.html              Entry pages: site, widget, order form, demo shop
└── .github/workflows/  CI, and the Android build with an emulator test
```

## Testing and CI

More than 100 component and unit tests run with a fake API. Every pull request must pass the check of the API types, the lint rules, the type check, the tests and the build. A change to the Android app is also installed on an emulator.

## Deployment

Render static site, deployed from `main` after CI passes. `VITE_GOOGLE_CLIENT_ID` is read during the build. Without it, the site has no Google button.

The site serves the API under its own address: Render forwards `/api/*` to the backend, and `npm run dev` does the same on your computer. The login cookie then belongs to this site, so browsers that block third-party cookies still accept it.

## Documentation

- [How the frontend works](docs/how-it-works.md): the widget, voice, pictures, orders, CSV, team, themes and privacy
- [Android app](android/README.md): how the APK is built, signed and tested
- [Backend documentation](https://github.com/ranastudent/ai-support-agent-backend#documentation): the agent, security, API and evaluation

## License

[MIT](LICENSE)

## Author

**Reduanul Islam**, junior backend / full-stack developer in Dhaka, Bangladesh

[GitHub](https://github.com/ranastudent) · [LinkedIn](https://www.linkedin.com/in/reduanul-islam-801363295/)
