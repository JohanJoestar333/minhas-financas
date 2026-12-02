# Test execution report · Release 1.0

| | |
|---|---|
| **Release** | 1.0 |
| **Date** | 02/12/2026 |
| **Tester** | Thomas |
| **Build** | https://minhas-financas.johannentrepreneur.workers.dev |
| **Plan** | [Test plan](test-plan.md) · [Test cases](test-cases.md) · [Bug log](bugs.md) |

## Summary

| Test cases | Passed | Failed | Not run |
|---|---|---|---|
| **46** | **34** | **0** | **12** |

- **11 bugs** found during testing, all fixed and retested. None open.
- **4 critical cases are not run yet.** They need a real Google account, a real bill or the live headers, which the automated runs can't cover. The app is shared with a small group of friends as a private beta until they pass.

## Results by area

| Area | Cases | Passed | Not run |
|---|---|---|---|
| Install and first access | 8 | 6 | 2 |
| Offline and updates | 3 | 2 | 1 |
| Google sign-in | 6 | 4 | 2 |
| Gmail bill import | 5 | 3 | 2 |
| File import | 6 | 4 | 2 |
| Lock and encryption | 6 | 5 | 1 |
| Backup | 2 | 1 | 1 |
| Security | 4 | 3 | 1 |
| Interface | 6 | 6 | 0 |

## Results by priority

| Priority | Cases | Passed | Not run |
|---|---|---|---|
| 1-critical | 17 | 13 | 4 |
| 2-high | 14 | 8 | 6 |
| 3-medium | 10 | 8 | 2 |
| 4-low | 5 | 5 | 0 |

## Not run yet

| Test case | Priority | Why |
|---|---|---|
| TC-LOGIN-001 Sign in with a real Google account | 1-critical | Passed with Google mocked. Run on the real iPhone app |
| TC-MAIL-004 Real card bill from the tester's own inbox | 1-critical | Needs a real bill email |
| TC-IMP-004 Card bill payment is not counted as spending | 1-critical | Needs a real checking statement and card bill from the same month |
| TC-SEC-003 Security headers on the live site | 1-critical | Check the live address on securityheaders.com |
| TC-INST-004 Opened inside WhatsApp or Instagram | 2-high | Run with the invite message sent to friends |
| TC-OFF-003 Update notice after a new release | 2-high | Run on the next open of the installed app |
| TC-LOGIN-006 Sign out | 2-high | Run after TC-LOGIN-001 |
| TC-MAIL-005 Password-protected Banco do Brasil bill | 2-high | Needs a real Banco do Brasil bill |
| TC-LOCK-006 Auto-lock after time away | 2-high | Run on the real iPhone app |
| TC-BKP-002 Restore with the wrong password | 2-high | Planned for the next run |
| TC-INST-008 Install on Android | 3-medium | No Android device available |
| TC-IMP-006 File that is too large | 3-medium | Planned for the next run |

## Release decision

Release 1.0 is live for a small group of invited friends (Google Testing mode, test users only). Before inviting more people, the four critical cases above must pass. Gmail import is limited to Gmail for now, as set in the test plan.
