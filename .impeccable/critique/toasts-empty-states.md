Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Toasts / empty states (re-score, 2026-12-11)

**Design Health Score: 29/40, Good.** 2026-12-10 scored 28/40 (70%); Phase 2 (2026-11-13) scored 21/36 (58%). Change since 2026-12-10: +1 (noise). Change since Phase 2: 58% to 72.5%. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 1 (2026-12-10: 1). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. Phase 2 scored this surface out of 36 (one heuristic did not apply), so compare with Phase 2 by percentage only.

Earlier headlines for this surface. Phase 2: Toast 188px wide on a phone. 2026-12-10: A failure toast looks like a confirmation.

## How it was reviewed

Browser, demo mode.
- Phone 375x812 in midnight for everything; toast colours measured in vellum and candlelit and vellum looked at; one queue test at 1280x800.
- Real toasts seen: a confirmation ("Loaded Goblin Ambush (demo) into the session.", "Draft kept. Create Character picks up where you left off."), a failure ("Could not open that encounter. Try again."), and a failure raised in the confirmation style ("Could not open the shop. Try again.").
- The queue was tested by raising five more through the notification service.
- Page-level empty states: "No Character Selected" (player) and "No Campaign Chosen" (game master).
- In-panel empty lines read: roster search, factions, followers, professions, other features, shops, loot lists (dashboard), roll log, combat log, curated loot (session), dice field.
- Not tested: whether a confirmation toast pauses under a pointer or focus.

## Design Specificity Verdict

**LLM assessment:** The pieces are designed and the writing is good: empty lines say what is missing and who can fix it, the two toast kinds differ in colour, icon, shape and behaviour. The system is let down by how it is used. A whole family of failures is sent through the confirmation toast, and the queue shows the oldest three whatever their kind.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `roster-empty`): midnight 1 found, 1 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 1 found, 1 allow-listed, 0 reported. No `page-overflow` in any theme.
Nothing is reported after the allow-list. The scan raises no toast.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed, and larger than stated.** P1, failures raised as confirmations. Seen live: "Could not open the shop. Try again." came up as a plain `.toast` with hairline `rgb(143,180,255)` and a 28x28px ✕, was spoken through `role="status"`, and was gone inside 5.3 seconds. The count in source is 31, not about 18. These are the `notify(` calls across `src/app` whose text is a failure:
  - `session-mode/session-mode.component.ts`: 17 (clock, date, location, nine rest and vote calls, spend hit die, eat or drink, cast, open a character sheet, sell).
  - `session-mode/loot-panel/loot-panel.component.ts`: 8.
  - `session-mode/shop-panel/shop-panel.component.ts`: 4.
  - `session-mode/encounter-loader/encounter-loader.component.ts`: 1.
  - `main-content/main-content.component.ts`: 1 (connect to the session).
  30 of the 31 sit in a request's `error:` handler; the other is a failed sheet load answered in `next`. For scale: 54 `notify(` calls in all, and 73 calls that do use `notifications.error(...)`. Two more `notify(` calls carry a refusal the player caused, not a failed request (a custom shop item with no price, a spell slot change the rules refuse); they are not in the 31.
- **Confirmed.** The queue is ordered by age. Six were raised, the fourth a failure: three confirmations showed, the line read "3 more waiting", and the failure was not on screen. "Dismiss all" left 0 toasts, so the unread failure went with them.
- **Confirmed.** A failure toast alone: class `toast is-error`, hairline `rgb(214,124,123)`, full width (345px), one "Dismiss" button of 78x44px, spoken through `role="alert"`, still on screen after 5 seconds. It offers no retry.
- **Partly.** Where the stack sits. It is `position: fixed` and centred on the viewport (`left: 50%` with a -50% shift), as the reviewer says. On the sheet its `bottom` computed to 128px, not 76px: 76px plus the 52px tab bar. Three toasts measured 345x258px here (32% of 812px) against the reviewer's 345x239px (29%); the messages differed.
- **Confirmed.** Ragged widths: 242px, 345px and 345px in one stack. The confirmation ✕ is 28x28px.
- **Confirmed in source.** The character Notes tab has no empty line (`pc-notes.component.html`).
- The dice button is 52x52px at x 309 to 361, y 694 to 746.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | "3 more waiting · Dismiss all" is honest. A waiting failure can sit unseen behind confirmations. |
| 2 | Match with the real world | 4 | Plain, specific sentences. Looked for jargon and found none. |
| 3 | User control and freedom | 3 | Dismiss one, dismiss all. Confirmations leave after 4 seconds whether read or not. |
| 4 | Consistency and standards | 2 | About 18 failure messages use the confirmation style (31 by the second count). Toast widths are ragged. The Notes tab has no empty line. |
| 5 | Error prevention | 3 | Not much to prevent here. Failure toasts carry no action. |
| 6 | Recognition rather than recall | 3 | Icon, hairline colour and words agree, when the right kind is used. |
| 7 | Flexibility and efficiency | 3 | Whole confirmation toast is tappable. No history of what was missed. |
| 8 | Aesthetic and minimalist design | 3 | Three toasts cover 29% of a phone screen. |
| 9 | Error recovery | 2 | "Try again." is advice with no button, and the mis-styled failures disappear on their own. |
| 10 | Help and documentation | 3 | Empty states name the next step and the person who can take it. |
| | **Total** | **29/40** | **Good** |

## What's Working

1. **Two kinds that differ in more than colour.** Confirmation: celestial hairline (`rgb(143,180,255)` midnight, `rgb(42,74,138)` vellum, `rgb(216,168,104)` candlelit), an "i" mark, shrink-to-fit, a small ✕, gone in 4 seconds, spoken through `role="status"`. Failure: crimson hairline (`rgb(214,124,123)`, `rgb(138,42,40)`, `rgb(225,137,109)`), a triangle, full width, a "Dismiss" button (78x44px), stays, spoken through `role="alert"`. Text is 12.12:1, 11.2:1 and 10.54:1 in the three themes.
2. **Empty lines that help.** "No followers yet. Your DM can grant you one." "No shops yet. Create one or import JSON, stock it with items, then open it from Session Mode." "No characters match that search." Each says what, and most say who or how.
3. **Page-level empty states.** "No Character Selected" (Cinzel 20px, 15.33:1) with "Open the menu at the top left to pick a character, or create a new one." and a 216x44px primary button; "No Campaign Chosen" with "Open Campaigns" (158x44px) and "New Campaign" (171x44px). The copy changes with the layout: it says "menu at the top left" only where there is one.

## Priority Issues

**[P1] Failures are raised as confirmations**
- What: "Could not open the shop. Try again." appeared with the celestial hairline and "i" mark and cleared itself after 4 seconds. The reviewer counted about 18 such calls (`notifications.notify('Could not …')`); the second measurement found 31, in session mode, the shop and loot panels, the encounter loader and the connect path.
- Why it matters: these are the failures that happen mid-session, when nobody is watching the screen for 4 seconds. The player or game master believes the action worked.
- Fix: send every "Could not" through `notifications.error(...)`; add a lint or test that fails on `notify('Could not`. Several of the 31 build their text through a helper (`errMsg`, `restVoteError`), so a text search for the literal alone will miss them.
- Command: `harden`

**[P2] The queue is ordered by age, not by kind**
- What: with six raised, three showed and the line read "3 more waiting · Dismiss all" (13px, 7.32:1). A failure raised fourth stays hidden until older confirmations time out or are dismissed, and "Dismiss all" clears it unread.
- Fix: failures jump the queue, and "Dismiss all" keeps unread failures.
- Command: `harden`

**[P2] Failure toasts offer no way to retry**
- What: "Could not open that encounter. Try again." has one button, "Dismiss". The user must find the control again, often after scrolling.
- Fix: an optional action on error toasts ("Retry") for calls that are safe to repeat.
- Command: `harden`

**[P2] Where the stack sits**
- What: phone: `position: fixed; bottom: 76px`, three toasts measure 345x239px, 29% of the 812px viewport, over the stat block on the sheet and over the Reward controls in session mode. Desktop 1280x800: the stack is centred on the viewport (x 435 to 845), not on the content column (centre x=800), and it covered rows of the Party Vitals Board.
- Fix: cap the visible stack at two on a phone and centre it on the main column at desktop.
- Command: `layout`

**[P3] Ragged widths**
- What: in one stack the toasts were 345, 242 and 315px wide, centred. Failures are full width, confirmations shrink to fit. Reads as untidy when mixed.
- Command: `polish`

**[P3] The confirmation ✕ is 28x28px**
- What: 5.26:1. The whole toast is tappable and 46px tall, so the target is fine; the visible control is small.
- Command: `adapt`

**[P3] Gaps and punctuation**
- What: the Notes tab shows no empty line at all. The search empty line is not announced. Three lines use a dash where the others use two sentences ("No other features yet — species traits, boons, and magic-item properties land here.", "No curated loot lists yet — prep one on the campaign dashboard.", "Your dice field is empty — drag dice here.").
- Command: `polish`

## Persona Red Flags

**Game master mid-combat:** the P1 above. A failed shop, loot drop or clock change looks like a success at a glance.
**One-handed phone user:** toasts sit low, above the tab bar and clear of the dice button (10px gap). "Dismiss" is 44px tall and in reach.
**First-time player:** empty lines that say "Your DM can add…" tell them it is not their job. Good.
**Screen-reader or keyboard user:** both kinds are spoken once through hidden live regions, and the visible text is `aria-hidden` to avoid a double reading. The mis-styled failures are spoken politely instead of as alerts.

## Minor Observations

- The session-mode empty lines ("No rolls yet this session.", "No health or condition changes yet this session.") are short and exact.
- "No professions yet. Your DM can grant a gathering or production profession once its prerequisite is met." is the longest; still one thought.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Partly fixed: a failure looked exactly like a confirmation, and was gone in six seconds (P1).** The failure toast now exists and is right: crimson hairline, triangle, worded "Dismiss", `role="alert"`, stays until dismissed, and messages queue (three on screen) where they used to overwrite each other. But 31 failure messages were never moved to it, and they are the live-session ones. That is why the same P1 is on this report again.
- **Fixed: inline empty states had no shared pattern (P2).** The global `.empty` class with its `min-height: 70vh` is gone from `styles.css`; `.panel-empty` is used 48 times across the templates, and the page-level state is its own component. One gap is left: the character Notes tab has no empty line.
- **Fixed: the game master's full-page empty state was a dead end on phones (P3).** It has "Open Campaigns" and "New Campaign".
- **Remains: feedback is given for some actions and withheld for similar ones (P2).** Dropping an item still moves the row with no message, and no reversible action offers Undo. This review scores it under the sheet.
- **Remains (minor):** the toast still carries a soft shadow (`box-shadow: var(--shadow)` in `toast.component.scss`), and "No characters match that search." still has no reset.
- **New in this review:** the queue's order, the missing retry, and where the stack sits. All three come with the queue that was added on 2026-12-10.
