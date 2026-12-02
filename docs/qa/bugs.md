# Bug log · Minhas Finanças 1.0

Every bug found while testing release 1.0, with the test case that found it. All of them are fixed and retested.

| Bug | Title | Priority | Found by | Status |
|---|---|---|---|---|
| [BUG-001](#bug-001) | The PIN confirmation screen disappears while setting a PIN | High | TC-LOCK-001 | ✅ Fixed |
| [BUG-002](#bug-002) | Importing the first real statement erases the Gmail connection | High | TC-IMP-005 | ✅ Fixed |
| [BUG-003](#bug-003) | Inter CSV shows the date as the transaction description | Medium | TC-IMP-002 | ✅ Fixed |
| [BUG-004](#bug-004) | The greeting doesn't show the user's name after the first sign-in | Low | TC-LOGIN-001 | ✅ Fixed |
| [BUG-005](#bug-005) | The welcome screen title jumps into the top bar while scrolling | Low | Exploratory | ✅ Fixed |
| [BUG-006](#bug-006) | No "Offline" tag when the app opens without internet and charts fail | Medium | TC-OFF-002 | ✅ Fixed |
| [BUG-007](#bug-007) | The install guide vanishes on the very first visit | Medium | TC-INST-001 | ✅ Fixed |
| [BUG-008](#bug-008) | "Trocar PIN" and "Bloquear agora" in the menu do nothing | High | TC-LOCK-001 | ✅ Fixed |
| [BUG-009](#bug-009) | On iPhone, the installed app forgets the invite link | High | TC-INST-007 | ✅ Fixed |
| [BUG-010](#bug-010) | The category chart only shows every other category name | Medium | TC-UI-004 | ✅ Fixed |
| [BUG-011](#bug-011) | A stray "demo" label floats in the collapsed top bar | Low | TC-UI-005 | ✅ Fixed |

## My favorite bug

**BUG-009.** On iPhone, an app added to the Home Screen keeps its data separate from Safari. A friend would open my invite link in Safari, follow the install guide, then open the new icon and land in an app that had never seen the invite, so "Continuar com Google" had nothing to connect to. Everything worked when tested in Safari, and the bug only showed up after the install step, which is exactly where real users go next. The fix keeps the invite in the address while the app is in Safari, so the Home Screen icon is saved with it.

---

### BUG-001

**The PIN confirmation screen disappears while setting a PIN** · High · Found by TC-LOCK-001

- **Given** the PIN lock is off
- **When** the user types a new 6-digit PIN
- **Then** the "Confirme o PIN" screen should appear and wait for the second entry
- **Actual:** the confirmation screen flashed and closed by itself, so the PIN could not be set

**Cause:** the first keypad's closing animation finished after the second keypad opened and hid it.
**Fix:** a new keypad cancels any pending close from the previous one. Retested with TC-LOCK-001 and TC-LOCK-002.

### BUG-002

**Importing the first real statement erases the Gmail connection** · High · Found by TC-IMP-005

- **Given** the user is exploring the demo and has already connected Gmail
- **When** they import their first real statement
- **Then** the demo data should be replaced and the Gmail connection kept
- **Actual:** the Gmail connection, the user's name and the settings were erased with the demo data

**Fix:** replacing the demo now keeps settings, the Gmail connection and the profile. Retested with TC-IMP-005 and TC-MAIL-001.

### BUG-003

**Inter CSV shows the date as the transaction description** · Medium · Found by TC-IMP-002

- **Given** a CSV statement exported from Inter
- **When** the user imports it
- **Then** each transaction should show the store or person as its description
- **Actual:** the description column showed the date, for example "15/10/2026"

**Fix:** the CSV reader looks for the description column first and never uses the date column for it. Retested with TC-IMP-002.

### BUG-004

**The greeting doesn't show the user's name after the first sign-in** · Low · Found by TC-LOGIN-001 (automated)

- **Given** a new user on the welcome screen
- **When** they sign in with Google for the first time
- **Then** the screen should greet them by name ("Olá, Ana!")
- **Actual:** it still showed the generic welcome until the app was reopened

**Fix:** the screen refreshes as soon as the Google profile arrives. Retested with the automated sign-in run.

### BUG-005

**The welcome screen title jumps into the top bar while scrolling** · Low · Found in exploratory testing

- **Given** a new user on the welcome screen
- **When** they scroll down
- **Then** the top bar should stay as it is
- **Actual:** the dashboard's compact title appeared in the top bar, even though there was no dashboard yet

**Fix:** the top bar only collapses while the dashboard is showing.

### BUG-006

**No "Offline" tag when the app opens without internet and charts fail** · Medium · Found by TC-OFF-002

- **Given** the app is opened without internet before the chart library was saved for offline use
- **When** the page loads
- **Then** the **Offline** tag should explain why charts are missing
- **Actual:** the error stopped the app before the tag was shown

**Fix:** the offline check runs before the libraries are loaded. Retested with TC-OFF-001 and TC-OFF-002.

### BUG-007

**The install guide vanishes on the very first visit** · Medium · Found by TC-INST-001

- **Given** a friend opens the app for the first time on an iPhone
- **When** the page finishes loading
- **Then** the install tip should stay on screen
- **Actual:** the page reloaded by itself a second later, as the offline mode was set up, and the tip disappeared

**Fix:** the page only reloads after an update when the user taps **Atualizar**. Retested with TC-INST-001 and TC-OFF-001.

### BUG-008

**"Trocar PIN" and "Bloquear agora" in the menu do nothing** · High · Found by TC-LOCK-001

- **Given** the PIN lock is on
- **When** the user taps ☰ → **Trocar PIN** or **Bloquear agora**
- **Then** the PIN screen should open
- **Actual:** nothing happened, and the browser console showed an error

**Cause:** after the code was split into several files, the menu was set up before the file with the lock functions had loaded.
**Fix:** the menu looks the functions up when tapped, not when the page loads. Retested with every menu action.

### BUG-009

**On iPhone, the installed app forgets the invite link** · High · Found by TC-INST-007

- **Given** a friend opens an invite link (`?g=…`) in Safari on an iPhone
- **When** they add the app to the Home Screen and open it from the icon
- **Then** the app should open ready for **Continuar com Google**
- **Actual:** the installed app had no Google connection, because iOS keeps Home Screen apps' storage separate from Safari and the invite had already been removed from the address

**Fix:** in Safari the invite stays in the address, so the Home Screen icon opens with it. The installed app applies it and then cleans the address. Retested with TC-INST-007 and TC-LOGIN-005.

### BUG-010

**The category chart only shows every other category name** · Medium · Found by TC-UI-004

- **Given** a month with 8 spending categories
- **When** the user opens **Gastos por categoria** in **Barras** view
- **Then** each bar should have its category name
- **Actual:** only 4 names showed (Combustível/Transporte, Mercado, Assinaturas…), the other bars had no label

**Cause:** the chart library skips labels it thinks don't fit, and a setting meant for the number axis was limiting the names to 6.
**Fix:** the category axis always shows every name. Retested with TC-UI-004.

### BUG-011

**A stray "demo" label floats in the collapsed top bar** · Low · Found by TC-UI-005

- **Given** the demo is open
- **When** the user scrolls down and the top bar collapses
- **Then** the bar should show only the month title and buttons
- **Actual:** the app name faded out but its small "demo" label stayed, floating on its own

**Fix:** the label fades out with the app name. Retested with TC-UI-005.
