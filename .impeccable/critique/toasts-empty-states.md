Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Toasts / empty states (re-score, 2026-12-10)

**Design Health Score: 28/40 — Good (bottom of band).** Phase 2 (2026-11-13) scored 21/36; change: 58% to 70%. P0 issues: 0 (Phase 2: 0). P1 issues: 1. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Toast 188px wide on a phone.

## How it was reviewed

Browser, demo mode, phone 375x812 midnight, plus what turned up while walking the other nine surfaces.
- Toasts seen live: "Loaded Goblin Ambush (demo) into the session." (confirmation) and "Could not open that encounter. Try again." (failure).
- Empty states seen live: full-page "No character selected" and "No campaign chosen"; inline ones on Renown, Followers, Professions, Features, roll log, combat log, curated loot, initiative, session loot, roster search.
- Inline empty states measured with computed styles on one sheet (font size, alignment, padding, box size).
- Source: `toast.component.html/.scss/.ts`, `notification.service.ts`, the message strings at its call sites, `empty-state.component.html`, `.empty*` rules in `styles.css`.
- Vellum and candlelit were not checked for the toast.

## Design Specificity Verdict

**LLM assessment:** The words are authored, the containers are not. Messages such as "Could not save the note. Your text is still here — try again." and "No loot lists yet. Create one, fill it with spoils, then drop it from Session Mode." are specific, honest and written for this table. The toast box itself is one celestial-outlined rectangle for every kind of message, and the inline empty states are whatever each panel's author typed that day.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `roster-empty`): midnight 1 found, 1 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 1 found, 1 allow-listed, 0 reported.
Nothing is reported after the allow-list.

**Checked by measurement (parent, after the review was read):**

- **Confirmed in source.** `NotificationService.notify()` defaults to 4000ms, `error()` passes 6000ms, and one subject holds one message, so a new toast replaces the one before it. The toast template and stylesheet have no failure variant.
- Phase 2 scored this surface out of 36 (one heuristic n/a); this run scored all ten. Compare by percentage: 58% then, 70% now.
- Phase 2 headline is fixed: the toast sizes to its text (max 92vw).

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Every failed request raises a toast and a `role="status"` announcement; several successes say nothing (dropping an item, saving "Edit Level", creating a character), while others do ("Bought … for …"). |
| 2 | Match with the real world | 3 | Plain table language with the object named ("Could not set {name}'s initiative. Try again."); no codes, no "Oops". |
| 3 | User control and freedom | 3 | Tap anywhere or the ✕ to dismiss; nothing can be held open, and no toast offers Undo for a reversible act. |
| 4 | Consistency and standards | 2 | Confirmation and failure toasts are pixel-identical (same celestial hairline, same "i" circle). Inline empty states come in three treatments on one sheet: Renown 15px with 24px padding, Followers 13px with 8px, Professions 13px centred in a 568px-tall box. |
| 5 | Error prevention | 3 | Refusals are explained with the fix ("… is a custom item, so it needs a price. Enter 0 to give it away."). |
| 6 | Recognition rather than recall | 3 | Empty states name who can change them ("Your DM can add factions for this campaign."); the full-page one changes its sentence by width (list on the left / menu at the top left). |
| 7 | Flexibility and efficiency | 2 | One message slot: a second toast replaces the first unread; no Retry on failures, no history. |
| 8 | Aesthetic and minimalist design | 3 | Toast is compact (max 92vw, 15px Newsreader); the Professions empty state is one sentence floating in 70vh of nothing. |
| 9 | Error recovery | 3 | Wording says what did not happen and what to do; the box gives it 6 seconds and no button. |
| 10 | Help and documentation | 3 | Empty states double as instructions and point at the screen where the thing is made. |
| | **Total** | **28/40** | **Good (bottom of band)** |

## Cognitive Load

Failed checklist items: 1 of 8 (low): **Working memory**: a failure toast that disappears after 6 seconds, or is replaced by the next message, has to be remembered. No decision points over 4 options.

## What's Working

1. **Failure copy with the consequence spelled out.** "Could not save {item}. The change was undone — try again." and "Could not dismiss {follower}. They are still with you — try again." tell the player the true state, which is what matters at a table.
2. **Screen-reader plumbing done properly.** The live region is always in the DOM, the visible text is `aria-hidden` so it is not read twice, and the dismiss button is a real 28px button with a name.
3. **Placement on phones is thought through.** The toast rises above the 52px dice button and the pinned tab bar (`bottom: calc(76px + bar height)`), and sizes to its text instead of a fixed width.

## Priority Issues

**[P1] A failure looks exactly like a confirmation, and is gone in six seconds**
- What: "Could not open that encounter. Try again." and "Loaded Goblin Ambush (demo) into the session." use the same border, icon and position. `NotificationService` holds one message; failures last 6000ms, confirmations 4000ms; a new message overwrites the old one.
- Why it matters: a DM tapping through initiative looks up at the players, looks back, and the "Could not set {name}'s initiative" toast has come and gone or been replaced. The board now shows a value the server never took.
- Fix: a crimson hairline and a different glyph for failures (the token exists); failures stay until dismissed and carry a "Try again" button; queue messages instead of replacing.
- Command: `harden`

**[P2] Inline empty states have no shared pattern**
- What: `renown-empty`, `follower-empty`, `inv-empty`, `note-empty`, `roll-log-empty`, `split-empty`, `spell-filter-empty` are each styled locally. On one sheet: 15px left-aligned with 24px padding; 13px left-aligned with 8px; and Professions, which borrows the global `.empty` class (`min-height: 70vh`) and so centres one 13px line in a 568px box.
- Why it matters: the same situation ("nothing here yet") reads three ways; on Professions it looks like a failed load.
- Fix: one `.panel-empty` rule (13px, `text-dim`, left-aligned, 12px padding, optional action) used by every panel; keep `.empty` for the full-page state only.
- Command: `polish`

**[P2] Feedback is given for some actions and withheld for similar ones**
- What: buying an item toasts; dropping one, saving a DM level edit and creating a character do not. Reversible actions never offer Undo.
- Why it matters: a player cannot learn whether silence means "done" or "nothing happened".
- Fix: decide the rule (suggested: toast when the result is not visible where the thumb is, or when the act can be undone) and add "Undo" to Drop / Remove.
- Command: `clarify`

**[P3] The DM's full-page empty state is a dead end on phones**
- What: "No campaign chosen" has no button; the list is behind the hamburger. The player version has "Create a Character".
- Fix: add "Open campaigns" (opens the drawer) and "New Campaign".
- Command: `onboard`

## Persona Red Flags

**Alex (DM, fast)**: single-slot toasts drop messages during rapid edits; no Retry.
**Sam (low vision / screen reader)**: failure and success differ by wording only; the announcement is polite (`status`) for failures too; 6 seconds is short for a magnified screen.
**Jordan (first-timer)**: served well: empty states explain what the thing is and who adds it.

## Minor Observations

- The toast carries `box-shadow: 0 10px 30px`, the one soft shadow met in the product; a hairline on `surface-2` would match the rest.
- At 375px most messages wrap to two lines; fine, but long names push to three.
- "No characters match that search." has no reset action.
- Full-page title reads "No Character Selected" while the button says "Create a Character"; consistent with each other, though the product's voice elsewhere prefers "hero".

## Questions to Consider

- Should a failure ever disappear on its own?
