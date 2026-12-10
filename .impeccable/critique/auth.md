Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Login / register / reset-password (re-score, 2026-12-10)

**Design Health Score: 29/40 — Good.** Phase 2 (2026-11-13) scored 26/40; change: +3. P0 issues: 0 (Phase 2: 0). P1 issues: 0. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Page can't scroll; Enter submits twice.

## How it was reviewed

Browser, after clearing local storage, signed out. Nothing was typed into any field and no form was submitted.
- Phone 375x812 midnight: `/login`, `/register`, `/reset-password?token=review` (fake token).
- Desktop 1024x768 vellum: `/login`, computed colours read after the theme transition settled.
- Candlelit not viewed.
- Source: the three templates and the error strings in the three components. Error, loading and success states were read from source, not produced.

## Design Specificity Verdict

**LLM assessment:** The login card is the product's cover and it looks like one: a gold double-hairline frame, the arcane sigil, "TABLE MIMIC" in wide-tracked Cinzel, a soft celestial wash behind. It is restrained and recognisably this app in both midnight and vellum. Register is the same card with a generic six-field sign-up form poured into it; reset drops the sigil and uses a third header arrangement.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `login`, `register`, `reset-password`): midnight 0 found, 0 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 0 found, 0 allow-listed, 0 reported.
Nothing is reported after the allow-list.

**Checked by measurement (parent, after the review was read):**

- The detector reports 0 findings on all three pages in all three themes.
- Not re-measured by the parent. Error, loading and success states were read from source by the reviewer; nothing was typed or submitted.
- Phase 2 headline is fixed: Enter no longer submits twice (fix #7) and each card fits a phone screen.
- Related and still open: the auth service enforces no password minimum on register.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Buttons relabel while working ("Creating account…"); errors are `role="alert"`. A dashed, disabled submit never says what is missing, and the reset page shows a normal form for a bad token. |
| 2 | Match with the real world | 3 | Plain labels; "Enter in Demo Mode" assumes the visitor knows what the demo is. |
| 3 | User control and freedom | 3 | Each page links to the others; a show/hide eye on the first password field (not on the confirm field). |
| 4 | Consistency and standards | 3 | Three header patterns: sigil + "Table Mimic" (login), sigil + "Create Your Account" (register), "Table Mimic" + "Reset your password" with no sigil (reset). |
| 5 | Error prevention | 3 | "At least 8 characters." sits under the password and is tied by `aria-describedby`; mismatch is caught inline; submit is disabled until the form is valid. |
| 6 | Recognition rather than recall | 3 | Visible labels above every field; `autocomplete` set correctly (`username`, `current-password`, `new-password`, `given-name`, `email`). |
| 7 | Flexibility and efficiency | 3 | Password managers work; demo mode is one tap; the username field is not focused on load. |
| 8 | Aesthetic and minimalist design | 3 | Login is spare; register asks first name, last name, email, username, password, confirm, and fills 701 of 812px. |
| 9 | Error recovery | 3 | "Could not sign you in. Check your username and password, then try again." is exact; "That username or email may already be in use." leaves the user guessing which. |
| 10 | Help and documentation | 2 | Nothing says what Table Mimic is; "Ask a Table Mimic admin for a reset link." names no person and no way to reach one. |
| | **Total** | **29/40** | **Good** |

## Cognitive Load

Failed checklist items: 0 of 8 (low). No decision point over 4 options. Register has six inputs in one view, which is at the edge of comfortable on a phone.

## What's Working

1. **Phone fit.** Inputs are 301x36 with 16px text (no zoom on iOS), submit and demo buttons 301x44, no horizontal overflow, each card fits 812px without scrolling.
2. **The system's own disabled rule is followed.** "Sign In" is a dashed hairline in `text-dim`, not a faded button, and turns solid when the form is valid.
3. **Error sentences say what happened and what to try**, including the reset case: "This reset link is invalid or has expired. Ask a Table Mimic admin for a new one."

## Priority Issues

**[P2] Register asks for more than the product uses**
- What: First name, Last name, Email, Username, Password, Confirm password. Password recovery is by an admin-issued link, so the email has no visible purpose; nothing explains why names are needed.
- Why it matters: a player invited at the table makes an account on their phone while the group waits; six fields with a phone keyboard is the slowest part of joining.
- Fix: username + password (+ confirm) only, or mark name and email "optional" with one line on what they are for.
- Command: `distill`

**[P2] A disabled button is the only validation message**
- What: "Create Account" stays dashed while `form.invalid`. The template has messages only for mismatch and server errors; a malformed email or a 7-character password leaves a dead button and no text.
- Why it matters: the user cannot tell which of six fields is wrong.
- Fix: keep the button enabled and show a line under the first invalid field on submit, or show per-field text on blur ("Enter an email like name@example.com").
- Command: `clarify`

**[P2] Password recovery ends in a sentence**
- What: login says "Forgot your password? Ask a Table Mimic admin for a reset link." with no contact. The reset page accepts any `token` value and shows the full form; the failure appears only after two passwords are typed and submitted.
- Why it matters: a locked-out player has nowhere to go from the screen; one with a stale link does the work before learning it is dead.
- Fix: name who the admin is ("the person who runs your table's server" or a contact line from configuration); validate the token on load and show the expired message in place of the form.
- Command: `harden`

**[P3] The cover does not say what the book is**
- What: sigil and name only. "Enter in Demo Mode" has no line about what it shows or that nothing is saved.
- Why it matters: a first-time visitor sent a link by their DM cannot tell a character sheet app from a store page.
- Fix: one line under the name ("Character sheets and live sessions for your D&D table") and one under the demo button ("Look around with sample heroes. Nothing is saved.").
- Command: `onboard`

**[P3] Small finish items**
- What: no `h1` on any of the three pages (the brand is a `div`); text links are 31px tall ("Create an account" 103x31, "Sign in" 43x31); in vellum the link colour (rgb 113,77,28) is close to the surrounding text (rgb 96,83,56) with no underline; the card carries `box-shadow: 0 30px 80px rgba(0,0,0,0.6)` in a system that otherwise draws with hairlines; show-password is 36x36 and absent on the confirm field.
- Fix: make the brand or page title an `h1`; pad links to 44px; underline links; drop or lighten the shadow.
- Command: `polish`

## Persona Red Flags

**Jordan (first-timer)**: no description of the product; "Demo Mode" unexplained; six-field register.
**Sam (screen reader)**: no heading on any page; otherwise labels, `aria-describedby` and alerts are correct.
**Casey (phone)**: 31px links; register fills the screen edge to edge (card 55 to 756 of 812px), so the keyboard will cover the submit button.

## Minor Observations

- Reset's footer line "Remembered it after all?" is the one touch of personality in the flow and works.
- After a successful reset the page shows "Your password has been reset." and a "Back to Sign In" button (source only).
- The login card keeps its proportions on desktop (480px wide, centred) and holds in vellum.

## Questions to Consider

- What does the app do with a first name, last name and email today?
