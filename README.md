<div align="center">

# Minhas Finanças

**A private personal-finance dashboard that reads your bank statements right in the browser.**
Drop in a PDF, OFX or CSV from your bank and get charts, budgets, goals and a yearly recap, all without a server.

[**▶ Try the live demo**](https://minhas-financas.johannentrepreneur.workers.dev/?demo) · fake data, nothing to install

<img src="docs/screenshots/demo.gif" alt="Demo: scrolling the dashboard, switching chart type, changing accent color and theme, opening the yearly recap" width="760">

</div>

> The interface is in Brazilian Portuguese and is built around Brazilian banks (Itaú, Nubank, Inter…), Pix and credit card bills.

## Screenshots

| Light | Dark |
|---|---|
| <img src="docs/screenshots/light.png" alt="Dashboard in light mode"> | <img src="docs/screenshots/dark.png" alt="Dashboard in dark mode"> |

| iPhone | Goals | Settings | Yearly recap |
|---|---|---|---|
| <img src="docs/screenshots/mobile-light.png" alt="Dashboard on a phone"> | <img src="docs/screenshots/goals.png" alt="Savings goals with progress rings"> | <img src="docs/screenshots/menu.png" alt="Settings panel in the iOS Settings style"> | <img src="docs/screenshots/retrospectiva.png" alt="Yearly recap story card"> |

## Features

- **Import anything your bank exports:** OFX/QFX (any bank), CSV (Nubank, Inter and generic layouts), Itaú statement PDFs and credit card bills. A review step lets you fix the bank name, account type and any flipped signs before importing.
- **No double counting:** re-importing the same month, or the same account in two formats, is detected. Credit card bill payments and transfers between your own accounts are kept out of the totals.
- **Automatic categories** with rules it learns from you ("always classify *Padaria X* as *Alimentação fora*").
- **Dashboard:** balance over time, spending by category, month-by-month comparison, top merchants, a spending calendar, end-of-month forecast and a plain-language summary of what changed.
- **Budgets per category** with pace markers, **recurring bills and subscriptions** detection, and **unusual expense** alerts.
- **Savings goals** with progress rings and a forecast of when you'll reach them.
- **Notes and #tags** on any transaction, plus search and filters by category, tag, amount range and day.
- **Yearly recap** in a Stories / Spotify Wrapped style.
- **Import bills straight from Gmail:** one tap fetches the card bills your banks email you (Nubank, Banco do Brasil Ourocard, Itaú, Inter), including password-protected PDFs, read-only and straight from your phone to Google.
- **Installable and offline:** add it to your iPhone or Android home screen and it opens full screen, works without internet, and keeps your data on the device.
- **iOS-inspired design:** light and dark themes, accent colors that also drive the chart palette, reorderable and resizable cards, and a Settings-style menu.

## Privacy & security

**Everything stays on your device.** Statements are parsed and stored only in your browser. There's no backend, no account, no analytics. Each person who opens the app gets their own private copy.

- **Encrypted lock:** PIN or password, AES-GCM 256 with PBKDF2 (600k iterations), attempt limits and auto-lock.
- **Encrypted backups** by default.
- **Gmail:** read-only, token only in memory and revoked after each sync, CSRF-protected, and only DKIM/DMARC-authenticated emails from your banks are used.
- **Locked-down page:** strict Content-Security-Policy, no CDN, no inline scripts, anti-clickjacking, and automated tests against malicious file contents.

Details, limits and recommended server headers: [SECURITY.md](SECURITY.md).

## Quality assurance

The app was tested like a real product before release. Everything is in [`docs/qa/`](docs/qa):

- [Test plan](docs/qa/test-plan.md): scope, risks, environments and what's out of scope
- [Test cases](docs/qa/test-cases.md): written in Given / When / Then, each with a test priority
- [Test execution report](docs/qa/test-execution-report.md): results of the release 1.0 run
- [Bug log](docs/qa/bugs.md): every bug found and how it was fixed

## Install on your phone

Open the app (your own copy, or the live demo) once with internet, then:

- **iPhone:** on the first visit the app shows a short step-by-step guide (it detects iOS 26's new ⋯ menu, older iOS, Chrome on iPhone and in-app browsers like WhatsApp). In short: Safari → **⋯ → Share → Add to Home Screen**, keep **Open as Web App** on. You can reopen the guide anytime from ☰ → **Instalar app**.
- **Android / desktop Chrome:** use **Install app** in the browser menu or in the app's ☰ menu.

After the first visit a service worker keeps the app and its libraries cached, so it opens and works fully offline. Installing it to the home screen also means iOS won't clear its storage after a period without use.

## Import from Gmail (optional, free)

Banks in Brazil email the monthly card bill as a PDF. The app can fetch those for you:

1. Whoever hosts the app sets up Google sign-in once (see [Turn on "Sign in with Google"](#turn-on-sign-in-with-google-for-everyone-one-time-free)).
2. Tap the ✉︎ button (or ☰ → **Buscar faturas no e-mail**). Google asks you to sign in, you come back to the app, and each new bill goes through the usual review step.

Banco do Brasil bills are protected with the first 5 digits of your CPF. The app asks for it, and can remember it only when the PIN lock is on.

## Run it

No build step and no dependencies to install:

```bash
git clone https://github.com/JohanJoestar333/minhas-financas.git
open minhas-financas/index.html   # or just double-click it
```

Opening the file directly works, but offline mode and installing need it to be served over http(s). Locally, run `python3 -m http.server` in the folder and open `http://localhost:8000`.

On first open you get the welcome screen. Add `?demo` to the address to load fictional data instead, and use the sample files in [`examples/`](examples) to try importing. Importing your own file replaces the demo data.

> Chart.js and pdf.js live in `vendor/`. If that folder is empty, run `sh scripts/vendor.sh` once to download them.

## Project structure

```
index.html            Page markup
js/config.js          Settings for whoever hosts the app (Google client ID)
manifest.webmanifest  App name, icons and colors for installing (PWA)
sw.js                 Service worker: offline cache for the app and its libraries
icons/                App icons (home screen, favicon)
css/styles.css        All styles (light/dark tokens, iOS components, safe areas)
js/                   Plain scripts, loaded in this order and sharing one global scope
  core.js             Formatting, dates, colors, categories, rules, state and categorization
  pdf.js              PDF statement readers (Itaú layout + generic reader)
  dashboard.js        Accounts, periods and the dashboard cards
  charts.js           Chart.js setup and charts
  details.js          Drill-down modals, transactions table, modal helper
  settings.js         Learned rules, menu actions, appearance, card layout and order
  demo.js             Fictional demo data
  events.js           Toasts and page event wiring
  storage.js          IndexedDB storage, PIN encryption and lock screen
  import.js           OFX / CSV / PDF import pipeline and review step
  features.js         Goals, notes & tags, yearly recap
  email.js            Gmail import: OAuth (read-only), bill attachments, PDF passwords
  pwa.js              Install prompt, update notice and offline indicator
  main.js             Startup
vendor/               Chart.js and pdf.js (bundled, no CDN)
examples/             Fictional OFX and CSV files for testing imports
scripts/              Screenshot and GIF generator (Playwright)
docs/qa/              Test plan, test cases, execution report and bug log
docs/screenshots/     Images used in this README
```

## Host it on your own website

The app is a static folder, so any host works (Cloudflare, Netlify, Vercel, GitHub Pages, your own site…). It needs **https** for offline mode, installing and Gmail.

The live demo runs on **Cloudflare Workers** (free plan), deployed from this repo on every push. `wrangler.jsonc` publishes the folder as a static site, `.assetsignore` keeps docs and scripts off the live site, and `_headers` sets the security headers.

1. Run `sh scripts/vendor.sh` once to download Chart.js and pdf.js into `vendor/`.
2. Copy the whole folder to your site, for example to `public/financas/` in a Vite/React project, so it's served at `https://your-site.com/financas/`.
3. Share the link. Each person installs it to their home screen and gets **their own private copy**: data is stored only in their own browser, so nobody (including you) can see anyone else's finances. The invite link survives the install: the home-screen icon opens with the invite already applied, even though iOS keeps the installed app's storage separate from Safari.

Want a demo link for a portfolio? Add `?demo`: `https://your-site.com/financas/?demo` opens with fictional data. Without it, new users see a welcome screen and start empty.

If your host sends its own `Content-Security-Policy` header, make sure it doesn't block the app's files or `https://gmail.googleapis.com` and `https://oauth2.googleapis.com`.

## Turn on "Sign in with Google" for everyone (one time, free, no code)

You (the person hosting) do this once. Your friends only tap **Continuar com Google**.

1. In [Google Cloud Console](https://console.cloud.google.com), create a project (free, no credit card) and enable the **Gmail API**.
2. In **Google Auth Platform**, set up the consent screen: type **External**, app name, your email. Keep the publishing status on **Testing**.
3. Under **Clients**, create a **Web application** client with:
   - Authorized JavaScript origin: `https://your-site.com`
   - Authorized redirect URI: `https://your-site.com/financas/` (the exact address of the app, with the trailing slash)
4. Open the app, go to ☰ → **Configurar Gmail** and paste the client ID. The app shows the exact origin and redirect URI to copy.
5. Tap ☰ → **Convidar amigos** and send the link (`…/financas/?g=…`). Whoever opens it gets a login screen and just signs in with Google.
6. Add each friend's Gmail under **Google Auth Platform → Audience → Test users** (up to 100 people).

Users see a one-time "Google hasn't verified this app" screen (Advanced → Continue), because read-only Gmail access is a restricted permission and the app is in Testing mode. To open it to anyone without the test-user list, you'd submit the app for Google's verification. Since all mail is processed on the device and nothing goes to a server, the paid security assessment shouldn't apply, but verification takes time.

**Safety notes:** the invite link only carries the public client ID, never a token. If someone opens a link with a different ID than the one already set, the app asks before switching. Optionally, you can also hard-code the ID in `js/config.js` so even the link isn't needed.

## Regenerate the screenshots and GIF

Go to **Actions → Screenshots → Run workflow**. A Playwright script opens the demo, takes the light/dark/mobile screenshots, records a short session, converts it to a GIF with ffmpeg and commits everything to `docs/screenshots/`.

To run it locally instead:

```bash
npm install --no-save playwright && npx playwright install chromium
node scripts/screenshots.mjs   # the GIF also needs ffmpeg installed
```

## Roadmap

- [ ] Automated tests: unit tests for the OFX/CSV/PDF readers and categorization, plus Playwright end-to-end tests in GitHub Actions
- [x] Installable iPhone web app (PWA) that works offline
- [x] Import card bills from Gmail
- [ ] Bill readers for more banks

## License

[MIT](LICENSE)
