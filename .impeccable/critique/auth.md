Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Login / register / reset-password (re-score, 2026-12-11)

**Design Health Score: 29/40, Good.** 2026-12-10 scored 29/40; Phase 2 (2026-11-13) scored 26/40. Change since 2026-12-10: 0. Change since Phase 2: +3. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 1 (2026-12-10: 0). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. The total did not move, but what was reviewed did: this is the first run in which a form was filled and a sign-in was submitted, and that is where the P1 comes from.

Earlier headlines for this surface. Phase 2: Page can't scroll; Enter submits twice. 2026-12-10: Six-field register; a dashed button is the only validation.

## How it was reviewed

Reached by pressing Sign Out.
- `/login`, `/register` and `/reset-password` at 375x812 in midnight, each empty and filled with made-up values.
- Every text node measured in vellum and candlelit; `/login` looked at in vellum and candlelit with its error showing.
- `/login` measured at 1024x768 and 1280x800.
- Sign-in was submitted once with made-up values. The local auth service was not running, so the request failed with a refused connection, which is the only failure seen.
- The register form was filled with bad values and not submitted.
- `/reset-password` was opened without a token, which is its error state; a valid reset link could not be made.

## Design Specificity Verdict

**LLM assessment:** The card is the most composed single view in the app: a compass mark, the name in wide Cinzel, one plain sentence of what the product is, and nothing else. It is this product's own and it holds in all three themes. Underneath, the forms do the minimum. Register says nothing when a field is wrong, and sign-in gives the same sentence for a wrong password and a server that cannot be reached.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `login`, `register`, `reset-password`): midnight 0 found, 0 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 0 found, 0 allow-listed, 0 reported. No `page-overflow` in any theme.
Nothing is reported after the allow-list.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed in source, not reproduced live.** P1, an unreachable server reported as wrong credentials. `login.component.ts` shows "Could not sign you in. Check your username and password, then try again." whenever the auth service answers `success: false`, and `auth.service.ts` turns every failed request into that same answer (`catchError(() => of({ success: false }))`), whatever the cause. The page's separate "Could not sign you in. Try again." for a thrown error can therefore never show. No sign-in was submitted in the second pass.
- **Confirmed.** Register with "not-an-email" in Email, "tq" in Username and 5 characters in Password, each field blurred: no message appeared, the card's text was unchanged, every border stayed `rgb(42,52,100)`, no field had `aria-invalid`, the email field was classed `ng-valid`, and "Create Account" stayed disabled. The form has four fields.
- **Confirmed.** None of the three pages has an `h1`, `h2` or `h3`.
- **Confirmed.** Fields are 301x36px with 16px text. "Show password" is 36x36px. "Create an account" is 103x31px and "Sign in" 43x31px, both with `text-decoration: none`. Buttons are 301x44px. The login card is 343px wide.
- **Confirmed.** `/reset-password` with no token says "This reset link is incomplete. Ask a Table Mimic admin for a new one.", leaves both fields enabled and the button disabled. Only the first field has a show-password button and it has no `aria-pressed`.
- On `/login` focus starts on the page body.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Buttons go from dashed to solid when the form is complete. No in-progress state was seen on submit. |
| 2 | Match with the real world | 3 | Honest copy ("No mail is sent", "Ask a Table Mimic admin for a reset link"). The failure sentence named the wrong cause. |
| 3 | User control and freedom | 3 | Links between the pages, show-password, demo mode. A dead reset link still shows two live fields. |
| 4 | Consistency and standards | 3 | Fields are 36px beside 44px buttons. Register is titled for the task, the other two for the product. No heading elements. |
| 5 | Error prevention | 2 | Register: "not-an-email" counts as valid, a 5-character password changes nothing on screen, the button just stays off. |
| 6 | Recognition rather than recall | 3 | Labels above, hints below. Links are not underlined. |
| 7 | Flexibility and efficiency | 3 | Correct `autocomplete` on every field. Demo mode is one tap. |
| 8 | Aesthetic and minimalist design | 4 | Looked for clutter and found none. |
| 9 | Error recovery | 2 | A refused connection is reported as "Check your username and password". |
| 10 | Help and documentation | 3 | Field hints are short and true. Password recovery depends on knowing an admin. |
| | **Total** | **29/40** | **Good** |

## What's Working

1. **The card.** 343px wide on a phone, 480x649px centred at 1024 and 1280px, no overflow at any size. No text under 4.5:1 in any theme on any of the three pages.
2. **Field plumbing.** Labels are real `<label for>`, hints are tied with `aria-describedby`, `autocomplete` is `username`, `current-password`, `new-password`, `given-name`, `email`. Field text is 16px, so a phone does not zoom on focus.
3. **The error block is a real alert.** `role="alert"`, a tinted box with a crimson hairline, 14px text at 5.43:1 (midnight), 4.97:1 (vellum), 5.62:1 (candlelit). Typed values are kept.
4. **Demo mode says what it is:** "Sample characters and campaigns. Nothing is saved."

## Priority Issues

**[P1] A server that cannot be reached is reported as wrong credentials**
- What: with the auth service down, `POST http://localhost:8085/api/v1/auth/authenticate` failed with `ERR_CONNECTION_REFUSED` and the page said "Could not sign you in. Check your username and password, then try again."
- Why it matters: on game night, during an outage or on bad venue wifi, every player with a correct password is told to retype it. They cannot tell their mistake from the server's.
- Fix: branch on the failure. No response or a 5xx: "Could not reach Table Mimic. Check your connection and try again." A 401: the current sentence. The branch has to start in the auth service, which today hides the difference.
- Command: `harden`

**[P2] Register gives no feedback on bad input**
- What: with "not-an-email" in Email, "tq" in Username and 5 characters in Password, then focus moved on: no message appeared, no field changed (every border stayed `rgb(42,52,100)`, no `aria-invalid`), the email field was classed valid, and "Create Account" stayed dashed and disabled with no reason. The hint "At least 8 characters." (12px, 5.86:1) did not change.
- Fix: validate on blur, turn the hint into the error for that field, and say under the button what is still missing.
- Command: `clarify`

**[P2] No headings**
- What: none of the three pages has an `h1`; "Table Mimic" and "Create Your Account" are styled blocks. A screen-reader user landing on the page has no heading to confirm where they are.
- Command: `harden`

**[P2] Small targets on a phone**
- What: fields 301x36px. "Show password" 36x36px. "Create an account" 103x31px and "Sign in" 43x31px. Buttons are 301x44px. At 1280px the buttons are 42px and fields 35px, which is fine for a pointer.
- Command: `adapt`

**[P3] Links are colour only, and in vellum barely that**
- What: no underline in any theme. Midnight: link `rgb(212,176,106)` beside body `rgb(145,149,175)`. Vellum: link `rgb(113,77,28)` beside body `rgb(96,83,56)`, two near-identical browns.
- Fix: underline.
- Command: `polish`

**[P3] Reset page details**
- What: without a token it says "This reset link is incomplete. Ask a Table Mimic admin for a new one." (good) but leaves both fields open and the button off. Only the first field has a show-password button, and that button has no `aria-pressed`. Two different made-up values in the two fields produced no mismatch message, though with the link already dead the reviewer could not say it would not appear on a live one.
- Command: `harden`

## Persona Red Flags

**First-time player:** "Create an account" is a small gold phrase in a sentence; "Enter in Demo Mode" is a full-width button. Many will try the demo first, which is not a bad outcome. On Register they get no help when the button will not light.
**One-handed phone user:** everything is in one column in the middle of the screen. Fields are 36px.
**Game master mid-combat:** a sign-out during a session (it is not confirmed, see Settings) lands here, and any hiccup reads as a wrong password.
**Screen-reader or keyboard user:** labels, hints and the alert are right. No headings. Focus starts on the page body, not the first field.

## Minor Observations

- The disabled "Sign In" label is 5.86:1, so it can still be read.
- "or" between the two buttons is 13px between two hairlines. Fine.
- Whether a successful registration signs the user in or returns here was not seen (the form was not submitted).

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: the cover did not say what the book is (P3).** Under the name: "Character sheets and live sessions for your D&D table." Under the demo button: "Sample characters and campaigns. Nothing is saved."
- **Partly fixed: register asked for more than the product uses (P2).** Six fields are now four (First Name, Email, Username, Password). First Name and Email each carry a line saying what they are for ("Your table sees this on your characters.", "One account per email. No mail is sent."). Email is still required.
- **Partly fixed: password recovery ended in a sentence (P2).** A reset link with no token now says so on load. The source only checks that a token is present, so a stale token still fails after both passwords are typed. The login page still names no person and no way to reach one.
- **Remains: a disabled button is the only validation message (P2).** Re-measured above; nothing changed.
- **Remains: small finish items (P3).** No heading on any page, 31px links, no underline, the 36x36px show-password button, and the card's `box-shadow: 0 30px 80px` (still in `styles.css`).
- **New in this review:** the sign-in failure sentence. On 2026-12-10 nothing was submitted, and that report called the same sentence "exact".
