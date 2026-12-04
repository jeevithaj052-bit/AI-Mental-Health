# MindCare AI

A wellness companion web app: chat, mood tracker, mood analytics, voice emotion detection, AI wellness suggestions and settings. Built with React + Vite. All data stays in your browser (localStorage).

## Run on your laptop

1. Install **Node.js 18 or newer** from https://nodejs.org (check with `node -v`).
2. Open a terminal in this folder and run:

```bash
npm install
npm run dev
```

3. Your browser opens at **http://localhost:5173**. If not, open that address yourself.

Other commands:

```bash
npm run build     # production build into /dist
npm run preview   # serve the production build locally
```

> The microphone (Voice Emotion page) works on `localhost`. Allow the permission when your browser asks.

## Datasets

All datasets are plain CSV files in `datasets/`, so you can open and edit them in Excel or any editor.

| File | Used for |
|---|---|
| `datasets/emotion_dataset.csv` | Training data (`text,label`) for the chat. 326 sentences (English and Hinglish) across `happy, calm, neutral, sad, anxious, angry`. A Naive Bayes classifier in `src/lib/classifier.js` learns from it every time the app starts. |
| `datasets/mood_history_sample.csv` | 28 days of example check-ins (`days_ago,mood,source,confidence,intensity,tags,note`). Loaded by the **Load sample data** button. |
| `datasets/journal_prompts.csv` | 30 journal prompts (`prompt,category`). One is shown per day on the Journal page. |

**Improve the chat:** add more rows to `emotion_dataset.csv` (one sentence per line, with one of the six labels), then restart `npm run dev`. More varied sentences give better detection. The Settings page shows how many rows were loaded.

Chat replies and recommendations are also data, in `src/data/`:

- `responses.json` – replies per emotion, keyword topics (sleep, motivation, loneliness) and the crisis message
- `recommendations.json` – music, exercise and tip per mood

## How the chat decides what to say

1. Crisis words (self-harm, suicide) trigger a safety message with helpline info.
2. Keyword topics (sleep, motivation, lonely, greetings, thanks).
3. Otherwise the dataset-trained classifier predicts the emotion and picks a reply from `responses.json`.
4. If it is not confident, a gentle follow-up question is used.

## Project structure

```
datasets/            CSV datasets
src/
  App.jsx            sidebar + page switching
  pages/             Dashboard, Ritual, Chat, Tracker, Journal, Analytics, Voice, Wellness, Settings, Help
  components/        Icon (line icons), Breathe (breathing orb), Garden (mood garden), EventCard, Toolkit, Charts, Records
  scripts/           chatbot-demo.mjs (terminal chat), evaluate.mjs (accuracy test), build-demo.mjs
  demo/              app-demo.html (video-style app) and chatbot-demo.html, with their templates
  lib/               classifier, chat engine, voice analysis, insights, milestones, share card, ambient sound, storage, CSV parser
  data/              reply + recommendation JSON
  styles.css         design tokens + all styling (light, dark and auto theme)
```

## Notes

- This app gives general wellness support. It is not medical advice or a substitute for a professional.
- The chat is a small local model, not a large language model. To use a real LLM, replace `getReply` in `src/lib/chat.js` with a call to your own backend (keep API keys on a server, never in frontend code).
- Voice detection is a simple heuristic on loudness, brightness and pauses, so treat results as rough estimates.

## Try the chatbot (no app needed)

| What | How |
|---|---|
| **Full app demo (video style)** | Double-click `demo/app-demo.html`. The whole MindCare app in the style of the reference video: Dashboard, Chat AI, Mood Tracker, Mood Analytics, Voice Emotion, AI Wellness and Settings, with sample data preloaded. No install needed. |
| **Chatbot inspector** | Double-click `demo/chatbot-demo.html`. Shows how the chatbot decides each reply and lets you teach it new sentences. |
| **Terminal chat** | `npm run chat` (or `node scripts/chatbot-demo.mjs --once "I feel sad today"` for one reply with probabilities) |
| **Accuracy test** | `npm run evaluate`. Trains on 80% of the dataset and tests on the 20% it has never seen, averaged over 10 random splits. |
| **Rebuild the demos** | `npm run build:demo`. Run this after you edit the dataset or replies so the demo uses your latest version. |

**How accurate is it?** About **71%** on sentences it has never seen (averaged over 10 splits; the range is roughly 65% to 77%). Random guessing would be about 17%. It is strongest on *anxious* and weakest on *angry*. This is a small model trained on a small dataset, so it will make mistakes. More varied sentences in `datasets/emotion_dataset.csv` raise the score, and `npm run evaluate` shows by how much.

The chatbot's logic is in three small files with no dependencies, shared by the app, the terminal demo and the web demo: `src/lib/nb.js` (the classifier), `src/lib/engine.js` (safety check, keywords, model, fallback) and `src/lib/csv.js`.

## Features

- **Dashboard:** one-tap mood check-in, breathing orb, streak, **Mind Garden** (a flower per day, coloured by mood)
- **Chat:** dataset-trained mood detection, "Log this as..." button, helpline shortcut
- **Mood:** intensity, tags and notes
- **Journal:** a daily prompt (from a dataset), saved entries, search
- **Analytics:** week summary in words, tag patterns (what lifts or weighs on your mood), trend, 28-day calendar
- **Voice:** on-device voice mood estimate
- **Wellness:** guided breathing, ambient sounds (rain, deep calm, ocean), music, movement, tips
- **Help:** helplines and a 5-4-3-2-1 grounding exercise
- **Settings:** theme, profile, reminders, backup and restore
- **Daily ritual:** a 1-minute flow (3 slow breaths, mood, one line) that ends with a new flower
- **Event countdown:** add an exam or deadline; the advice changes as the date gets closer
- **Coping toolkit:** your own list of things that help, shown on the dashboard when mood is low
- **Share my week:** creates a PNG of your garden and a few numbers (no notes or journal text)
- **Reminders:** choose a time; a browser notification appears while the app is open
- **Mood tint:** the dashboard glow takes the colour of your latest mood
- **Milestones:** gentle badges for showing up (nothing expires)
- **Installable and offline:** after `npm run build` and hosting over https, the browser offers "Install app"

## Design notes

- The look is calm and flat: one accent colour (iris), hairline borders, and a serif (Fraunces) for headings with Nunito for the interface.
- The breathing orb on the Dashboard and Wellness pages is the main feature. Tap it to start a 4-4-6 breathing pattern.
- Change colours in the `:root` block at the top of `src/styles.css`. Dark mode values are in the two blocks right below it.
- Theme (Auto, Light, Dark) is chosen in Settings and remembered.

## Chatbot upgrade included in this version

- Six always-available suggested prompts for stress, sadness, loneliness, motivation, calming down and sleep.
- Browser speech-to-text input (where supported) and text-to-speech replies.
- Copy individual replies and export the visible conversation to a `.txt` file.
- Clear-chat confirmation and a 100-message history limit to keep browser storage manageable.
- Shortcuts from detected mood replies to save a mood, open Wellness breathing exercises, or reflect in the Journal.
- Crisis reply shortcut to support resources, including findahelpline.com. The existing crisis response includes India's Tele-MANAS number.
- Clearer privacy and non-clinical support disclaimer.

The chat model is still an offline, dataset-trained Naive Bayes classifier plus response rules; it is **not** a generative LLM or a clinical tool. A production generative chatbot requires a server-side API integration, safety filtering, rate limiting, consent, and an explicit privacy policy. Do not put API keys in React/frontend files.

## Chatbot upgrade (v2)

This update adds the following client-side features to the existing React + Vite app without replacing the dashboard or its current routes:

- Quick mood check-in inside Chat, including 1–5 intensity and an optional short note; saved into the existing mood tracker.
- Six guided wellness prompts: grounding, a one-minute reset, thought reflection, choosing a small next step, gratitude, and sleep wind-down.
- Save supportive replies to a local reflection list, with removal controls.
- Helpful / not-helpful feedback on bot replies, stored locally.
- Export and clear conversation controls remain available, along with voice input/output, mood logging, and crisis-support links.
- The new `chatFeedback` and `savedReplies` fields are included in local app state and backup restore defaults.

### Run locally

1. Install Node.js (LTS).
2. Extract the ZIP and open the `project` directory in VS Code.
3. Run `npm install`.
4. Run `npm run dev` and open the local URL shown by Vite.

### Important limitations

The chatbot remains a local, dataset-based wellness demo. These features do not add a hosted generative AI model, cloud database, authentication, or cross-device sync. App data is stored in browser local storage on this device and may be lost if browser data is cleared. Do not enter identifying or highly sensitive details. This is not a diagnostic tool or a substitute for professional or emergency care.


## WhatsApp and Instagram (v3)

`server/index.js` is a small dependency-free Node server that connects the same chatbot engine to WhatsApp (Cloud API) and Instagram (Messaging API). The new **Channels** page previews the experience and lists setup steps.

```bash
cp .env.example .env     # fill in your Meta tokens
npm run server           # webhooks on :8787 (/webhook/whatsapp, /webhook/instagram)
npm run dev              # the app; /api calls are proxied to the server
```

- Webhook signatures (`X-Hub-Signature-256`) are verified with `META_APP_SECRET`; unsigned requests are rejected.
- Commands in chat: `HELP`, `MOOD 1-5`, `SUMMARY`, `BREATHE`, `STOP`, `START`, `DELETE`.
- Privacy: only a hashed sender ID and mood labels are stored in `server/data/users.json`; message text is not saved.
- Meta only allows free-form replies within about 24 hours of the user's last message. Proactive reminders would need an approved WhatsApp template, which is not included.
- Check Meta's current docs for token setup and app review; the Graph API version is set by `GRAPH_VERSION`.

## Safety plan

The **Safety plan** page lets a user write warning signs, coping steps, trusted contacts and a safer-space step. It is stored locally and included in backups.

## Login and support numbers (v4)

- **Login page:** name and Gmail/email (mobile number optional). It is a profile gate, not secure authentication: there is no password and nothing leaves the browser. To show a **Sign in with Google** button, create a Google OAuth web client ID and put `VITE_GOOGLE_CLIENT_ID=...` in a `.env` file, then restart `npm run dev`. Real account security would need a server that verifies Google's token.
- **Sign out** is in the sidebar; your data stays on the device.
- **Support and emergency numbers:** edit `src/lib/contacts.js`. They show on the login page (before sign-in), the Help page and the sidebar.

## v5: Google accounts, message-a-friend, colour refresh

- **Google sign-in:** the login page has a **Continue with Google** button that opens Google's account chooser. Paste your Client ID into `src/config.js` (or set `VITE_GOOGLE_CLIENT_ID` in `.env` and restart `npm run dev`); if it is not set, the button tells the user to use the form and a console warning is logged. Your photo and email appear in the sidebar. Add your site address (for example `http://localhost:5173`) as an authorised JavaScript origin in Google Cloud Console. The token is only decoded in the browser, so this is a convenience, not secure authentication.
- **Safety plan, people I can message:** save trusted people with a WhatsApp number and/or Instagram username. WhatsApp opens with a ready message (`wa.me`). Instagram opens the chat (`ig.me`), and the message is copied because Instagram cannot prefill text. No Meta account or API is needed for this.
- **Colour refresh:** aurora background, colour-coded navigation, gradient accents, and a daily thought on the Dashboard. Animations respect "reduce motion".

## v6: accounts for everyone, editable numbers

- **Anyone can create an account** (name, email, optional mobile, password of 8+ characters) or sign in. Each account has its own check-ins, journal and settings on this device. Passwords are salted and hashed in the browser and cannot be recovered. This separates people sharing a browser; it is not server-side security. Google sign-in (see above) also creates an account automatically.
- **Support and emergency numbers can be added, edited, removed or reset** from the Help page ("Add or edit numbers"). They are shared by everyone using this browser. Defaults live in `src/lib/contacts.js`.


## Shared emergency contacts (v7 update)

The Help page and sign-up page display the same emergency/support contact list. With the Node server running (`npm run server` alongside `npm run dev`), edits are stored in `server/data/contacts.json` and shared with everyone accessing the same deployed server. The server validates contact names and phone numbers. If the server is not running, the app falls back to browser-local storage and clearly reports that changes are local only.

This is a simple project/demo admin flow: anyone who can access the Help page can edit contacts, as requested. For a public production deployment, protect contact editing with an administrator login/rate limiting and deploy the server with persistent storage. The existing account system remains browser-local; it is not secure multi-device authentication. Google sign-in still requires a valid OAuth Client ID and cannot securely authenticate a Google account without provider configuration.
