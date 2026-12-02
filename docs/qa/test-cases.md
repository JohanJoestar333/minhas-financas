# Test cases · Minhas Finanças 1.0

Written in Given / When / Then. Each case has a test priority (see the [test plan](test-plan.md#5-test-priority-labels)) and its result from the release 1.0 run on 02/12/2026. Bugs found are in the [bug log](bugs.md).

**Type:** *Manual* is run by hand. *Automated* is run with a local Playwright script, where Google and Gmail are mocked.

**Then** and **And** are the expected results. **Actual result** is what happened in the run; it is empty (—) for cases not run yet.

## Summary

| ID | Test case | Priority | Type | Result |
|---|---|---|---|---|
| [TC-INST-001](#tc-inst-001) | Install guide on first visit (iOS 26) | 2-high | Manual + Automated | ✅ Pass |
| [TC-INST-002](#tc-inst-002) | Install guide for older iOS | 3-medium | Automated | ✅ Pass |
| [TC-INST-003](#tc-inst-003) | Install guide in Chrome on iPhone | 3-medium | Automated | ✅ Pass |
| [TC-INST-004](#tc-inst-004) | Opened inside WhatsApp or Instagram | 2-high | Manual | ⏸ Not run |
| [TC-INST-005](#tc-inst-005) | Dismissing the guide | 3-medium | Automated | ✅ Pass |
| [TC-INST-006](#tc-inst-006) | Guide stays out of the way | 4-low | Automated | ✅ Pass |
| [TC-INST-007](#tc-inst-007) | Invite link survives the install | 2-high | Automated | ✅ Pass |
| [TC-INST-008](#tc-inst-008) | Install on Android | 3-medium | Manual | ⏸ Not run |
| [TC-OFF-001](#tc-off-001) | Works with no internet | 2-high | Automated | ✅ Pass |
| [TC-OFF-002](#tc-off-002) | Offline indicator | 4-low | Automated | ✅ Pass |
| [TC-OFF-003](#tc-off-003) | Update notice after a new release | 2-high | Manual | ⏸ Not run |
| [TC-LOGIN-001](#tc-login-001) | Sign in with a real Google account | 1-critical | Manual | ⏸ Not run |
| [TC-LOGIN-002](#tc-login-002) | Second sign-in skips the account picker | 3-medium | Automated | ✅ Pass |
| [TC-LOGIN-003](#tc-login-003) | Forged sign-in response is rejected (CSRF) | 1-critical | Automated | ✅ Pass |
| [TC-LOGIN-004](#tc-login-004) | User cancels on Google's screen | 3-medium | Automated | ✅ Pass |
| [TC-LOGIN-005](#tc-login-005) | Invite with a different Google client | 2-high | Automated | ✅ Pass |
| [TC-LOGIN-006](#tc-login-006) | Sign out | 2-high | Manual | ⏸ Not run |
| [TC-MAIL-001](#tc-mail-001) | Fetch bills from Gmail | 1-critical | Automated | ✅ Pass |
| [TC-MAIL-002](#tc-mail-002) | No duplicates on the next fetch | 1-critical | Automated | ✅ Pass |
| [TC-MAIL-003](#tc-mail-003) | Fake bank email is ignored | 1-critical | Automated | ✅ Pass |
| [TC-MAIL-004](#tc-mail-004) | Real card bill from the tester's own inbox | 1-critical | Manual | ⏸ Not run |
| [TC-MAIL-005](#tc-mail-005) | Password-protected Banco do Brasil bill | 2-high | Manual | ⏸ Not run |
| [TC-IMP-001](#tc-imp-001) | Import an OFX statement | 1-critical | Automated | ✅ Pass |
| [TC-IMP-002](#tc-imp-002) | Import Nubank and Inter CSV files | 1-critical | Automated | ✅ Pass |
| [TC-IMP-003](#tc-imp-003) | Same statement imported twice | 1-critical | Automated | ✅ Pass |
| [TC-IMP-004](#tc-imp-004) | Card bill payment is not counted as spending | 1-critical | Manual | ⏸ Not run |
| [TC-IMP-005](#tc-imp-005) | First real import replaces the demo | 2-high | Automated | ✅ Pass |
| [TC-IMP-006](#tc-imp-006) | File that is too large | 3-medium | Automated | ✅ Pass |
| [TC-LOCK-001](#tc-lock-001) | Turn on the PIN lock | 1-critical | Manual | ✅ Pass |
| [TC-LOCK-002](#tc-lock-002) | Easy PIN is refused | 2-high | Automated | ✅ Pass |
| [TC-LOCK-003](#tc-lock-003) | Wrong PIN several times | 1-critical | Automated | ✅ Pass |
| [TC-LOCK-004](#tc-lock-004) | Password instead of PIN | 2-high | Automated | ✅ Pass |
| [TC-LOCK-005](#tc-lock-005) | Data is encrypted on the device | 1-critical | Automated | ✅ Pass |
| [TC-LOCK-006](#tc-lock-006) | Auto-lock after time away | 2-high | Manual | ⏸ Not run |
| [TC-BKP-001](#tc-bkp-001) | Encrypted backup and restore | 1-critical | Automated | ✅ Pass |
| [TC-BKP-002](#tc-bkp-002) | Restore with the wrong password | 2-high | Automated | ✅ Pass |
| [TC-SEC-001](#tc-sec-001) | Malicious statement contents | 1-critical | Automated | ✅ Pass |
| [TC-SEC-002](#tc-sec-002) | App embedded in another website | 1-critical | Automated | ✅ Pass |
| [TC-SEC-003](#tc-sec-003) | Security headers on the live site | 1-critical | Manual | ⏸ Not run |
| [TC-SEC-004](#tc-sec-004) | Live site only publishes the app | 2-high | Manual | ✅ Pass |
| [TC-UI-001](#tc-ui-001) | Light and dark themes | 3-medium | Manual | ✅ Pass |
| [TC-UI-002](#tc-ui-002) | Accent color drives the charts | 4-low | Automated | ✅ Pass |
| [TC-UI-003](#tc-ui-003) | Reorder and hide cards | 3-medium | Automated | ✅ Pass |
| [TC-UI-004](#tc-ui-004) | Every category name shows in the chart | 4-low | Manual | ✅ Pass |
| [TC-UI-005](#tc-ui-005) | Collapsed top bar | 4-low | Manual | ✅ Pass |
| [TC-UI-006](#tc-ui-006) | Yearly recap | 3-medium | Manual | ✅ Pass |

## Install and first access

### TC-INST-001

**Install guide on first visit (iOS 26)**

`test-priority-2-high` · Manual + Automated · **✅ Pass**

- **Given** a friend opens the app link in Safari on an iPhone for the first time
- **When** the page loads
- **Then** the "Instale no seu iPhone" guide slides up
- **And** it shows the iOS 26 steps: **⋯** → **Compartilhar** → **Adicionar à Tela de Início** → keep **Abrir como App Web** on → **Adicionar**
- **And** following the steps adds the app icon to the Home Screen

**Actual result:** The guide appeared with the 5 iOS 26 steps (automated run). On the tester's iPhone, following them added the icon to the Home Screen and the app opened full screen.

### TC-INST-002

**Install guide for older iOS**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** Safari on iOS 18 opens the app for the first time
- **When** the guide appears
- **Then** it shows the classic steps starting with **Compartilhar**
- **And** the link under the steps switches to the iOS 26 version and back

**Actual result:** The guide showed the 4 classic steps starting with **Compartilhar**. The link switched to the iOS 26 steps and back.

### TC-INST-003

**Install guide in Chrome on iPhone**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** Chrome on an iPhone opens the app for the first time
- **When** the guide appears
- **Then** it shows the Chrome steps (**Compartilhar** next to the address → **Adicionar à Tela de Início**)
- **And** the iOS version switch is hidden

**Actual result:** The guide showed the 3 Chrome steps, starting with **Compartilhar** next to the address. The iOS switch was hidden.

### TC-INST-004

**Opened inside WhatsApp or Instagram**

`test-priority-2-high` · Manual · **⏸ Not run**

- **Given** a friend taps the link inside WhatsApp on an iPhone
- **When** the in-app browser opens the page
- **Then** the guide highlights the note telling them to open the link in Safari first
- **And** after **⋯ → Abrir no Safari**, the guide works as in TC-INST-001

**Actual result:** —

### TC-INST-005

**Dismissing the guide**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** the install guide is open
- **When** the user taps **Agora não** or **Entendi** and reloads the page
- **Then** the guide closes and does not come back on reload
- **And** it can be reopened from ☰ → **Instalar app**

**Actual result:** Closed with both buttons, did not come back after reloading, and ☰ → **Instalar app** opened it again.

*Showing it again after 3 days was not checked in this run.*

### TC-INST-006

**Guide stays out of the way**

`test-priority-4-low` · Automated · **✅ Pass**

- **Given** the app is opened on a desktop computer, from the `?demo` link, or from the installed Home Screen icon
- **When** the page loads
- **Then** the install guide does not appear

**Actual result:** No guide on desktop, on the `?demo` link or in the installed app.

### TC-INST-007

**Invite link survives the install**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** a friend opens an invite link (`?g=…`) in Safari on an iPhone
- **When** they install the app and open it from the Home Screen icon
- **Then** in Safari, the invite stays in the address so the icon is saved with it
- **And** the installed app opens with the invite applied and then removes it from the address

**Actual result:** In Safari the address kept `?g=…`. In the installed app the invite was applied and `?g=…` was removed from the address.

*Found BUG-009 (the installed app forgot the invite).*

### TC-INST-008

**Install on Android**

`test-priority-3-medium` · Manual · **⏸ Not run**

- **Given** Chrome on an Android phone opens the app
- **When** the guide appears
- **Then** the **Instalar agora** button opens Chrome's install prompt
- **And** after installing, the app opens full screen from its icon

**Actual result:** —

## Offline and updates

### TC-OFF-001

**Works with no internet**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** the app was opened once with internet
- **When** the phone goes offline and the app is reopened
- **Then** the app opens from the saved copy
- **And** the charts library loads

**Actual result:** 26 files were saved on the first visit. Offline, the app reopened and the chart library loaded.

### TC-OFF-002

**Offline indicator**

`test-priority-4-low` · Automated · **✅ Pass**

- **Given** the device has no internet
- **When** the app is open
- **Then** an **Offline** tag shows in the top bar

**Actual result:** The **Offline** tag showed in the top bar.

*Found BUG-006. The tag disappearing when the connection returns was not checked in this run.*

### TC-OFF-003

**Update notice after a new release**

`test-priority-2-high` · Manual · **⏸ Not run**

- **Given** the app is installed and a new version is deployed
- **When** the user opens the installed app
- **Then** a notice with an **Atualizar** button appears
- **And** tapping it reloads into the new version with all data kept
- **And** nothing reloads until the user taps it

**Actual result:** —

*Release 1.0 was deployed after the tester's first install, so the next open of the installed app is a good time to run this.*

## Google sign-in

### TC-LOGIN-001

**Sign in with a real Google account**

`test-priority-1-critical` · Manual · **⏸ Not run**

- **Given** the tester's Gmail is listed as a test user
- **When** they tap **Continuar com Google** in the installed iPhone app and accept on Google's screens
- **Then** Google shows the "not verified" screen once (**Avançado → Continuar**) and asks for read-only Gmail access
- **And** the app comes back to the dashboard and greets the user by name

**Actual result:** —

*In the automated version (Google mocked) the greeting showed "Olá, Ana!" after sign-in. Found BUG-004.*

### TC-LOGIN-002

**Second sign-in skips the account picker**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** the user signed in before
- **When** they fetch bills again
- **Then** Google opens with their account already chosen (login hint)

**Actual result:** Google opened with `login_hint=ana.lima@gmail.com` and without the account picker.

### TC-LOGIN-003

**Forged sign-in response is rejected (CSRF)**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** an attacker sends the user a link to the app with a fake Google response in the address
- **When** the app opens
- **Then** the token is removed from the address right away
- **And** no request is made to Gmail
- **And** the app shows "Não foi possível confirmar o login do Google"

**Actual result:** Token removed from the address, 0 calls to Gmail, message "Não foi possível confirmar o login do Google. Tente de novo." Same result with no saved state and with an expired state.

*Also run with no saved state and with an expired state (older than 10 minutes). Same result.*

### TC-LOGIN-004

**User cancels on Google's screen**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** the user started signing in
- **When** they cancel on Google's consent screen
- **Then** the app comes back and shows "Acesso ao Gmail cancelado"
- **And** no data changes

**Actual result:** "Acesso ao Gmail cancelado" shown, 0 calls to Gmail.

### TC-LOGIN-005

**Invite with a different Google client**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** the app is already connected to one Google client
- **When** the user opens an invite link with a different client ID
- **Then** the app asks "Trocar a conexão do Gmail?" before changing anything

**Actual result:** The app asked "Trocar a conexão do Gmail?" before changing anything.

### TC-LOGIN-006

**Sign out**

`test-priority-2-high` · Manual · **⏸ Not run**

- **Given** the user is signed in
- **When** they choose ☰ → sign out
- **Then** the Google access is revoked
- **And** the account row and greeting disappear
- **And** their financial data stays on the device

**Actual result:** —

## Gmail bill import

### TC-MAIL-001

**Fetch bills from Gmail**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the inbox has card bill emails from supported banks (Gmail mocked)
- **When** the user taps the ✉︎ button
- **Then** each bill is imported
- **And** Gmail is only asked for read-only access, and the access is revoked when the fetch ends

**Actual result:** 7 of 7 test transactions imported ("Nubank: 3 novos — Nubank · Cartão: 4 novos"). Scope was `gmail.readonly`, the access was revoked and no token was left stored.

### TC-MAIL-002

**No duplicates on the next fetch**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** all bills were already imported
- **When** the user fetches again
- **Then** nothing is imported twice
- **And** the app shows "Nenhuma fatura nova no e-mail"

**Actual result:** Nothing imported again; "Nenhuma fatura nova no e-mail" shown.

### TC-MAIL-003

**Fake bank email is ignored**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the inbox has an email that looks like it came from a bank but fails DKIM and DMARC
- **When** the user fetches bills
- **Then** the fake email is skipped
- **And** the summary says 1 email without a confirmed sender was ignored
- **And** only authenticated bills are imported

**Actual result:** The summary said "1 e-mail sem remetente confirmado foi ignorado" and only the 3 transactions from the authenticated email were imported.

### TC-MAIL-004

**Real card bill from the tester's own inbox**

`test-priority-1-critical` · Manual · **⏸ Not run**

- **Given** the tester's bank sends the card bill to Gmail
- **When** they fetch bills in the installed app
- **Then** the latest bill is found and its transactions match the PDF
- **And** totals and categories look right

**Actual result:** —

### TC-MAIL-005

**Password-protected Banco do Brasil bill**

`test-priority-2-high` · Manual · **⏸ Not run**

- **Given** the inbox has a Banco do Brasil bill protected with the first 5 digits of the CPF
- **When** the user fetches bills
- **Then** the app asks for the password
- **And** with the right digits the bill imports
- **And** with the PIN lock off, the password is not saved

**Actual result:** —

*Needs a real Banco do Brasil bill.*

## File import

### TC-IMP-001

**Import an OFX statement**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the user has an OFX file from their bank (`examples/`)
- **When** they tap **Importar extrato** and pick the file
- **Then** the transactions are imported and the app shows how many are new
- **And** the dashboard updates

**Actual result:** "Nubank: 3 novos" shown, 3 transactions added and the dashboard appeared.

*Files the app is less sure about (CSV, PDF) open a review step first, see TC-IMP-002.*

### TC-IMP-002

**Import Nubank and Inter CSV files**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the user has CSV exports from Nubank and Inter
- **When** they import them
- **Then** a review step shows the bank, account type and transactions before importing
- **And** each transaction has the right date, description and amount, and the description is never the date

**Actual result:** The review step opened for both files. Inter: 3 new, first one "29/11 · Supermercado Giassi · −R$ 89,90". Nubank card: 4 new, first one "27/11 · Pagamento recebido · R$ 500,00". No description was a date.

*Found BUG-003.*

### TC-IMP-003

**Same statement imported twice**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** a month was already imported
- **When** the user imports the same month again, or the same account in another format
- **Then** duplicates are detected and not counted twice

**Actual result:** "Nubank: 0 novos · 3 já existiam" shown; still 3 transactions.

### TC-IMP-004

**Card bill payment is not counted as spending**

`test-priority-1-critical` · Manual · **⏸ Not run**

- **Given** the checking account statement has the card bill payment, and the card bill is also imported
- **When** the user looks at the month's spending
- **Then** the bill payment is treated as a transfer
- **And** each purchase is counted once, from the card bill

**Actual result:** —

### TC-IMP-005

**First real import replaces the demo**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** the user explored the demo and set up Gmail
- **When** they import their first real statement
- **Then** the demo data is removed
- **And** their Gmail connection, name and settings are kept

**Actual result:** The import message started with "dados de exemplo removidos", and the Gmail connection and settings were still there.

*Found BUG-002.*

### TC-IMP-006

**File that is too large**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** the user has a file over 25 MB
- **When** they try to import it
- **Then** the app refuses it with a clear message and nothing changes

**Actual result:** "big.ofx: arquivo grande demais (máx. 25 MB)" shown; no transactions changed.

## Lock and encryption

### TC-LOCK-001

**Turn on the PIN lock**

`test-priority-1-critical` · Manual · **✅ Pass**

- **Given** the lock is off
- **When** the user goes to ☰ → Privacidade, chooses **PIN** and types a 6-digit PIN twice
- **Then** the lock turns on
- **And** the next time the app opens it asks for the PIN

**Actual result:** The lock turned on after the second entry, and the app asked for the PIN when reopened.

*Found BUG-001.*

### TC-LOCK-002

**Easy PIN is refused**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** the user is choosing a PIN
- **When** they type `123456` or `111111`
- **Then** the app says "Esse PIN é fácil de adivinhar. Escolha outro." and asks again

**Actual result:** "Esse PIN é fácil de adivinhar. Escolha outro." shown and the PIN was not accepted.

### TC-LOCK-003

**Wrong PIN several times**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the app is locked
- **When** someone types a wrong PIN 5 times
- **Then** the keypad is blocked for 30 seconds
- **And** even the right PIN is refused until the wait is over

**Actual result:** After the 5th try: "PIN incorreto. Aguarde 30 s". The right PIN during the wait: "Muitas tentativas. Tente de novo em 28 s".

*The wait doubling after each extra wrong try (up to 1 hour) was not timed in this run.*

### TC-LOCK-004

**Password instead of PIN**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** the user chose **Senha** when turning on the lock
- **When** the app is reopened and the user types a wrong password, then the right one
- **Then** the password field shows instead of the keypad
- **And** a wrong password shows how many tries are left
- **And** the right password opens the app

**Actual result:** Password field shown and keypad hidden. Wrong password: "Senha incorreta (1 de 5)". The right one opened the app with all 220 transactions.

### TC-LOCK-005

**Data is encrypted on the device**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the PIN lock is on
- **When** the app's stored data is inspected in the browser
- **Then** only encrypted data is stored, with no readable amounts or descriptions

**Actual result:** The stored record was `{enc: true, mode: "pass", it: 600000}` plus encrypted data, with no readable amounts or descriptions.

### TC-LOCK-006

**Auto-lock after time away**

`test-priority-2-high` · Manual · **⏸ Not run**

- **Given** **Bloquear depois de** is set to 1 minute
- **When** the user leaves the app for more than a minute and comes back
- **Then** the app asks for the PIN
- **And** the screen is hidden while switching apps, so amounts don't show in the app switcher

**Actual result:** —

## Backup

### TC-BKP-001

**Encrypted backup and restore**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** the user has data
- **When** they make a backup with a password, wipe the app and restore the file
- **Then** the backup file is encrypted by default
- **And** restoring with the password brings back all data

**Actual result:** The backup file was encrypted (AES-GCM) with no transactions or store names readable. Restoring it brought back all 220 transactions.

### TC-BKP-002

**Restore with the wrong password**

`test-priority-2-high` · Automated · **✅ Pass**

- **Given** the user has an encrypted backup file
- **When** they restore it with the wrong password
- **Then** the restore is refused with a wrong-password message

**Actual result:** A wrong-password message was shown and nothing was restored. The right password then restored all 220 transactions.

## Security

### TC-SEC-001

**Malicious statement contents**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** a statement has HTML and script tags in descriptions, bank names and the file name
- **When** the user imports it and opens every screen (21 views)
- **Then** nothing runs and the tags show as plain text

**Actual result:** 21 views checked: 0 injected elements, 0 scripts run, 0 popups.

### TC-SEC-002

**App embedded in another website**

`test-priority-1-critical` · Automated · **✅ Pass**

- **Given** another site loads the app inside a frame
- **When** the page opens
- **Then** the app refuses to show inside the frame

**Actual result:** The app left the frame instead of showing inside the other site.

### TC-SEC-003

**Security headers on the live site**

`test-priority-1-critical` · Manual · **⏸ Not run**

- **Given** the live build is deployed
- **When** its address is checked on securityheaders.com
- **Then** Content-Security-Policy, Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy and Permissions-Policy are present

**Actual result:** —

### TC-SEC-004

**Live site only publishes the app**

`test-priority-2-high` · Manual · **✅ Pass**

- **Given** the live build is deployed
- **When** `/README.md` and other repo files are opened on the live address
- **Then** they return Not Found; only the app files are published

**Actual result:** `/README.md` returned Not Found on the live address.

## Interface

### TC-UI-001

**Light and dark themes**

`test-priority-3-medium` · Manual · **✅ Pass**

- **Given** the app is open
- **When** the user switches the theme in ☰ → Aparência
- **Then** every screen and chart switches without unreadable text

**Actual result:** Dashboard, charts, menu and yearly recap checked in both themes; all text readable.

### TC-UI-002

**Accent color drives the charts**

`test-priority-4-low` · Automated · **✅ Pass**

- **Given** the app is open
- **When** the user picks another accent color
- **Then** buttons and all chart colors change to shades of the new color

**Actual result:** Accent changed from blue (#007aff) to red (#ff0031), and the chart colors changed to red and pink shades. The choice was kept after reloading.

### TC-UI-003

**Reorder and hide cards**

`test-priority-3-medium` · Automated · **✅ Pass**

- **Given** the dashboard is open
- **When** the user moves a card up with the arrows in ☰ → Organizar a página, hides another one and reopens the app
- **Then** the new order and hidden card are kept after reopening the app

**Actual result:** The moved card kept its new place and the hidden card stayed hidden after reloading.

### TC-UI-004

**Every category name shows in the chart**

`test-priority-4-low` · Manual · **✅ Pass**

- **Given** the month has 8 spending categories
- **When** the user looks at **Gastos por categoria** in **Barras** view
- **Then** all 8 category names show next to their bars

**Actual result:** All 8 names showed, from Alimentação fora to RU/UFSC.

*Found BUG-010.*

### TC-UI-005

**Collapsed top bar**

`test-priority-4-low` · Manual · **✅ Pass**

- **Given** the demo is open
- **When** the user scrolls down so the top bar collapses
- **Then** the bar shows only the month title and buttons, with no stray labels

**Actual result:** Only the month title and buttons showed once the fix was in.

*Found BUG-011.*

### TC-UI-006

**Yearly recap**

`test-priority-3-medium` · Manual · **✅ Pass**

- **Given** there is data from the current year
- **When** the user opens **Retrospectiva**
- **Then** the story cards open and move forward in order

**Actual result:** The recap opened and moved forward to the "Sua categoria nº 1" card.

*Going back and closing were not checked in this run.*
