# Security

Minhas Finanças handles bank statements, so it's built to keep that data on the user's device and to limit what can go wrong even if something else fails.

## How data flows

- **No backend.** The app is static files. Statements, bills and every number derived from them are parsed and stored only in the browser (IndexedDB) on the user's device. Nothing is uploaded to the host or anyone else.
- **Each user has a separate copy.** People who open the same link get separate data on their own phones. The host can't see anyone's finances.

## Protections

| Area | Protection |
|---|---|
| Data at rest | Optional lock with a 6-digit PIN or a password. When on, all data is encrypted with **AES-GCM 256**, the key derived with **PBKDF2-SHA256 at 600,000 iterations** and a random salt. The key is non-extractable and only lives in memory while the app is unlocked. |
| Brute force | After 5 wrong attempts the lock screen waits 30 s, then doubles the wait up to 1 h. Trivial PINs (`000000`, `123456`…) are rejected. A password is recommended for protection even if someone copies the device's data. |
| Leaving the app | Auto-lock when the app is in the background or idle (configurable), and the screen is blurred in the app switcher. |
| Backups | Exported backups are encrypted with a password (same AES-GCM + PBKDF2 setup) by default. Saved PDF passwords are never included. |
| Gmail access | OAuth with the **read-only** scope. The access token is kept only in memory, removed from the address bar immediately, validated against a one-time `state` value (CSRF), and **revoked right after each sync**. Only emails from the enabled bank senders are searched, and only emails that Gmail authenticated as really coming from that domain (DKIM/DMARC pass) are used. Attachments over 15 MB are skipped. |
| PDF passwords | Can only be remembered when the lock is on (stored inside the encrypted data). Turning the lock off deletes them. |
| Untrusted content | Every value that comes from a statement, bill or email (descriptions, bank names, file names) is escaped before display. This is covered by an automated test that imports files full of HTML/JS payloads and checks 21 views for injected elements. |
| Page lockdown | A strict Content-Security-Policy: scripts only from the app itself (no inline scripts, no `eval`, no CDN), network access only to the app and the Google APIs, no plugins, no forms, `base-uri` locked. Third-party libraries are bundled in `vendor/`. The app refuses to run inside another site's iframe (clickjacking). |
| Privacy | `no-referrer` everywhere; no analytics, cookies or trackers. |

## Limits worth knowing

- **Google's read-only Gmail permission covers the whole mailbox.** Google has no "attachments from one sender" permission. The app only ever queries the enabled bank senders, and the token is revoked right after.
- **A 6-digit PIN protects against someone holding the phone, not a forensic copy of the device.** For that threat, use a password.
- **If the lock is off,** data is stored unencrypted in the browser, protected only by the phone's own lock and the browser's sandbox.
- **The person hosting the app controls the code** that friends run. Only use a link from someone you trust.

## Recommended HTTP headers for the host

A `<meta>` Content-Security-Policy can't set everything. If you host the app yourself, also send these headers for the app's path (examples in [`docs/hosting-headers.md`](docs/hosting-headers.md)):

- `Content-Security-Policy` (same policy as the `<meta>` tag plus `frame-ancestors 'none'`)
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin`

## Reporting a problem

If you find a security issue, please open a private security advisory on GitHub instead of a public issue.
