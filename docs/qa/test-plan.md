# Test plan · Minhas Finanças 1.0

| | |
|---|---|
| **Product** | Minhas Finanças, a personal finance web app (PWA) |
| **Release** | 1.0 |
| **Tester** | Thomas |
| **Live build** | https://minhas-financas.johannentrepreneur.workers.dev |
| **Related** | [Test cases](test-cases.md) · [Execution report](test-execution-report.md) · [Bug log](bugs.md) |

## 1. Goal

Make sure a friend can open the link on their iPhone, install the app, sign in with Google and see their card bills turned into charts, and that their financial data never leaves their phone or leaks to anyone else.

## 2. What the app does

- Reads bank statements and card bills (PDF, OFX, CSV) and shows a dashboard: balance, spending by category, budgets, goals, recurring bills and a yearly recap.
- Fetches card bills from Gmail with read-only access.
- Installs on the iPhone Home Screen and works offline.
- Stores everything on the device, optionally encrypted with a PIN or password. There is no server.

## 3. Scope

### In scope

| Area | ID prefix | What is tested |
|---|---|---|
| Install and first access | `INST` | Install guide on iPhone (iOS 26 and older), Chrome on iPhone, in-app browsers, invite link after install |
| Offline and updates | `OFF` | Works without internet, offline indicator, update notice |
| Google sign-in | `LOGIN` | Sign-in flow, cancel, CSRF protection, invite with a different client ID |
| Gmail bill import | `MAIL` | Finding bills, duplicates, fake bank emails, password-protected PDFs |
| File import | `IMP` | OFX, CSV and PDF import, review step, duplicates, demo data |
| Lock and encryption | `LOCK` | PIN and password, wrong attempts, auto-lock, data at rest |
| Backup | `BKP` | Encrypted backup and restore |
| Security | `SEC` | Malicious files, clickjacking, security headers, what the live site exposes |
| Interface | `UI` | Themes, accent colors, card layout, charts, yearly recap |

### Out of scope for 1.0

- **Email providers other than Gmail.** Outlook, Yahoo and iCloud Mail are not supported yet, so bills from those inboxes are not tested.
- **Open Finance or direct bank connections.** The app only reads files and emails.
- **SMS import.**
- **Bill layouts not listed in the app.** Only the banks the app names (Nubank, Banco do Brasil, Itaú, Inter) and the generic readers are covered.
- **Google app verification.** The app stays in Google's Testing mode (up to 100 test users), so the public, verified sign-in flow is not tested.
- **Performance and load testing.** Each person's data is small and stays on their own phone.
- **A formal accessibility audit.**

## 4. Risks

| Risk | Impact | Test priority |
|---|---|---|
| Financial data leaks to another site, person or server | Very high | 1-critical |
| A fake "bank" email injects fake transactions | High | 1-critical |
| Someone with the phone opens the app without the PIN | High | 1-critical |
| Wrong totals (duplicates, bill payments counted as spending) | High | 1-critical |
| A friend can't install or sign in on iPhone | High | 2-high |
| Data lost after an update, a restore or a new import | High | 2-high |
| The app doesn't open without internet | Medium | 2-high |
| Visual problems in charts or layout | Low | 3-medium / 4-low |

## 5. Test priority labels

Each test case has one label, so it's clear where to start:

- `test-priority-1-critical`: security, privacy and money totals. Must pass to release.
- `test-priority-2-high`: install, sign-in, import and anything that can lose data.
- `test-priority-3-medium`: main features that have a workaround.
- `test-priority-4-low`: visual details.

## 6. Approach

- **Scripted test cases** written in Given / When / Then, run before the release.
- **Exploratory testing** on a real iPhone and in desktop Safari and Chrome, focused on the first-access flow.
- **Automated checks** run locally with Playwright for the cases marked *Automated*: security (XSS, CSRF, clickjacking, fake emails), offline mode and the sign-in flow. Google and Gmail are mocked in these runs, so each one also has a manual case on a real account.
- **Regression** of all `1-critical` and `2-high` cases after every bug fix.

## 7. Environments

| Environment | Used for |
|---|---|
| iPhone, Safari and the installed Home Screen app | Install, sign-in, real use |
| Desktop Chrome (macOS) | Dashboard, import, backup |
| Chromium with iPhone settings (iOS 26, iOS 18, Chrome on iPhone) | Install guide variants, automated checks |
| Live build on Cloudflare Workers | Security headers, what the site exposes |
| Android phone | Not available for 1.0 (see the execution report) |

## 8. Test data

- **Demo data** (`?demo`): three fictional accounts over four months.
- **Sample files** in [`examples/`](../../examples): fictional OFX and CSV statements.
- **Malicious files**: statements with HTML and script tags in the descriptions, bank names and file names.
- **Mocked Gmail responses**: real-looking bill emails, an email without DKIM/DMARC, and repeated emails.
- **Real accounts**: the tester's own Gmail and card bills, never committed to the repo (`.gitignore` blocks PDF, OFX, CSV and JSON files).

## 9. Entry and exit criteria

**Start testing when** the build is deployed to the live address and the Google client is set up in Testing mode.

**Release when:**

- every `1-critical` case passes
- no open bug with High priority
- every case that was not run is listed in the execution report with a reason
