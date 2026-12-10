Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Session live banner (re-score, 2026-12-10)

**Design Health Score: 26/40 — Acceptable (provisional, source only).** Phase 2 (2026-11-13) scored 27/40; change: -1. P0 issues: 0 (Phase 2: 0). P1 issues: 1. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Session start not announced.

## How it was reviewed

**Source only.** The banner does not render in demo mode (its component comment says it is "hidden entirely in demo mode", and a demo player never sees a live session: the sheet's Connect button stays "No session running"). Nothing below was seen in a browser; sizes are read from the stylesheet, not measured.
Read: `session-live-banner.component.html`, `.scss`, `.ts`, and its mount point in `sidenav.component.html` (inside the main content, above the routed page, only in the player view).

## Design Specificity Verdict

**LLM assessment:** The least designed surface of the ten. It is a 1px celestial box with a 16px cube glyph, the words "A session is live" and a primary button: correct, calm, and indistinguishable from an info notice. For the moment the whole product exists for (the DM opens the table, players sit down) it carries no campaign name, no DM, no state glow, and it lives in the page flow where a scroll hides it.

**Deterministic scan:** not covered. The surface does not render in demo mode, so the scan cannot reach it.

**Checked by measurement (parent, after the review was read):**

- **Confirmed in source.** The stylesheet sets no `position`, so the banner scrolls with the page. Its visible text never names the campaign; only the hidden status line and the picker dialog do.
- **Confirmed in source.** The background is the literal `rgba(120, 170, 255, 0.08)`. `check:tokens` only catches white-alpha literals, so it slips through.
- The banner never renders in demo mode, so neither the reviewer nor the detector saw it. The score is provisional. 27 to 26 is inside the noise of two separate reviews; no change shipped here is known to have made it worse.
- Phase 2 headline is fixed: a permanent `role="status"` region announces the session.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 2 | `.session-banner` is ordinary flow content above the sheet (`margin-bottom: 20px`), so it scrolls away with the page; a player three screens down the Spells tab gets no visible signal that the session started. Discovery is a 5-second poll. |
| 2 | Match with the real world | 3 | "A session is live", "Join Session", "Choose which character takes the field in …" is table language. |
| 3 | User control and freedom | 3 | Picker has Cancel, ✕, Escape and backdrop; it closes itself if the session ends. The banner cannot be dismissed, which is right for a state. |
| 4 | Consistency and standards | 2 | The same act is "Join Session" here and "Connect" on the sheet header. Background is a literal `rgba(120, 170, 255, 0.08)` with hex fallbacks, not a theme token; the error line borrows `.login-error`. |
| 5 | Error prevention | 3 | Only characters that belong to the live campaign are offered; Join is disabled with none selected and while "Joining…". |
| 6 | Recognition rather than recall | 2 | The visible banner never names the campaign (only the hidden screen-reader line does); with two live campaigns only the first found is shown. |
| 7 | Flexibility and efficiency | 2 | Always banner, dialog, select, button, even when exactly one character qualifies or the open sheet is that character. |
| 8 | Aesthetic and minimalist design | 3 | One line and one button; `.session-banner-text` is a column built for two lines but holds one. |
| 9 | Error recovery | 3 | "Could not join the session. Try again." inline in the dialog, which stays open. |
| 10 | Help and documentation | 3 | The no-eligible-character text gives the full path (open the character, Join Campaign, invite code, come back), but as a paragraph with no button. |
| | **Total** | **26/40** | **Acceptable (source-only; treat as provisional)** |

## Cognitive Load

Failed checklist items: 1 of 8 (low): **Working memory**: the player has to know which campaign "a session" refers to. No decision point over 4 options (the character select lists only members of that campaign).

## What's Working

1. **Announced properly.** A permanent `role="status"` region says "A session is live in {campaign}. Join Session to take your place." and the 5-second poll does not re-announce it.
2. **Phone layout is handled.** Below 560px the row wraps and the button takes the full width (`flex: 1 0 100%`).
3. **Honest empty case.** A player with no character in the campaign is told exactly why Join is unavailable and what to do.

## Priority Issues

**[P1] The call to the table can be off-screen**
- What: the banner is the first block of the scrolling page. On a phone the sheet header alone is about 420px, and a player reading Spells or Inventory is far below it. No toast, no top-bar mark, no change to the hamburger.
- Why it matters: "the DM started, everyone join" is the handoff the session depends on. A player who misses it sits outside initiative until someone says so out loud.
- Fix: pin it (`position: sticky; top: 0` under the phone top bar, or a "Live" pip in the top bar that opens the picker), and raise a toast once when the session appears.
- Command: `layout`

**[P2] It does not say which table**
- What: visible text is only "A session is live". The campaign name reaches screen readers and the dialog body, not the banner.
- Why it matters: players in two campaigns cannot tell which DM is calling; if both are live, the second is never shown.
- Fix: second line in the existing column: "{Campaign name}"; list every live session, one row each.
- Command: `clarify`

**[P2] Three steps for a one-option choice, under a second name**
- What: Join Session, then a dialog with a `<select>` preselected to the first eligible character, then Join Session again. The sheet header offers the same act as "Connect".
- Why it matters: at the table this is done with one thumb while the DM is talking.
- Fix: with one eligible character, the banner button reads "Join as {name}" and joins directly; show the picker only for two or more; use one verb in both places.
- Command: `distill`

**[P3] Not a themed surface**
- What: `background: rgba(120, 170, 255, 0.08)`, `var(--celestial, #6f8cff)`, no font size on the title (inherits body), no state treatment.
- Why it matters: on vellum an 8% blue wash on parchment is likely near-invisible (not verified in a browser); "live" is a state and the system's rule is that glow marks state.
- Fix: use the celestial tint token and the system's live/ready treatment (the green used by "Join Campaign" / "Start Session" would tie the three together).
- Command: `polish`

**[P3] The no-character case ends in a paragraph**
- What: 3 sentences of instructions; the only buttons are Cancel and a disabled Join Session.
- Fix: replace the disabled button with "Join this campaign…" that opens the Join a Campaign dialog.
- Command: `onboard`

## Persona Red Flags

**Casey (phone, distracted)**: banner scrolled out of view; two dialogs' worth of taps.
**Jordan (first-timer)**: "A session is live": whose? where? what happens when I join?
**Riley (edge cases)**: two live campaigns show one; a character open on screen is not the preselected one unless it happens to be first in the list.

## Minor Observations

- The glyph is a 16px wireframe cube, unrelated to the dice or sigil marks used elsewhere.
- `em` in the dialog text is used for the campaign name (rendered upright by the global reset), with an inline colour style.
- Because this surface was not rendered, contrast, wrap behaviour at 375px and the three themes are unverified.

## Questions to Consider

- When the DM starts the session, what should a player three screens down the Spells tab see?
