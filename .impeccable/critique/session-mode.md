Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Session mode (re-score, 2026-12-11)

**Design Health Score: 25/40, Acceptable.** 2026-12-10 scored 26/40; Phase 2 (2026-11-13) scored 20/40. Change since 2026-12-10: -1 (noise). Change since Phase 2: +5. P0 issues: 0 (2026-12-10: 0, Phase 2: 1). P1 issues: 2 (2026-12-10: 2). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. The score did not rise although both of the 2026-12-10 P1 issues are fixed: this reviewer found two different P1 issues on the same screen.

Earlier headlines for this surface. Phase 2: Whose-turn names 1.16:1 in vellum; 720px board. 2026-12-10: Shop control makes the page pan; Next Turn is not pinned.

## How it was reviewed

Browser, demo mode, game master role, a demo session started from "The Veiled Compass".
- Phone 375x812 in midnight (lobby and active encounter, whole page scrolled), vellum (initiative cards seen, every text node measured) and candlelit (every text node measured, not looked at).
- Desktop 1280x800 in midnight (top of the page and the initiative table). 1024x768 not walked.
- Pressed: Start Encounter, Next Turn, damage (30 to Lyra), Load encounter, Open Shop (failed in demo mode), the dice button and a d20 roll, End Session (cancelled).
- **A player's view of an active session cannot be reached in demo mode and was not reviewed.**
- Not seen because demo mode refused them or they need other clients: an open shop panel, a prepared loot pool, the loot-split vote, rest votes, the long-rest flow.
- Read from source: the turn vignette's rule, the remove-combatant confirmation, which failures are raised as confirmations.

## Design Specificity Verdict

**LLM assessment:** The parts that carry play are designed for this product and are good: a pinned turn bar that names who is up and who is next, initiative cards that say "Up" and "Next" in words as well as green and gold, a combat log that writes the arithmetic out. Around them the page is an unsorted stack of forms. On a phone it is 3717px in the lobby and about 4600px with five combatants, it opens on an empty "Spells (0)" box, and a row of small grey controls set in Arial sits inside the initiative panel as if the stylesheet had not reached them.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `session`, `session-encounter`): midnight 24 found, 24 allow-listed, 0 reported; vellum 18 found, 18 allow-listed, 0 reported; candlelit 24 found, 24 allow-listed, 0 reported. No `page-overflow` in any theme.
Nothing is reported after the allow-list. The three items reported on 2026-12-10 are gone: the `straggler` on `p.combat-log-note` and the 3.9:1 pixel reading on "End Session".

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed, and larger than stated.** P1, failures raised as confirmations. Pressing Open Shop in demo mode raised "Could not open the shop. Try again." as a plain `.toast` (no `is-error` class): hairline `rgb(143,180,255)`, a 28x28px ✕, spoken through `role="status"`, gone inside 5.3 seconds. In source the count is not about 18 but 31: `notify(` calls whose text is a failure, in five files. `session-mode.component.ts` 17, `loot-panel.component.ts` 8, `shop-panel.component.ts` 4, `encounter-loader.component.ts` 1, `main-content.component.ts` 1. 30 of the 31 sit in a request's `error:` handler. 73 other failures do use `notifications.error(...)`.
- **Confirmed.** P1, no order of importance. `main.scrollHeight` is 3717px in the lobby. With five combatants it was 4533px in this run and 4638px in the reviewer's (their page also held a combat-log entry). The "Initiative Order" title is at y=936 in an active encounter (y=864 in the lobby), y=691 at 1280x800 and y=761 at 1024x768. The first block on the page is the "Spells (0)" box, 343x194px.
- **Confirmed.** "Add Enemy" 93x28px Arial 13px; "Mute turn cue" 95x26px Arial 12px; "−" and "+" 36x36px Arial 16px at x=110 and x=152; "+XP" 49x36px Arial 12px; five inspiration pips 24x24px at x 48 to 152; remove "✕" 36x36px at x=182. Selects are 28px tall.
- **Confirmed.** The header's grid computes to `74px 255px` in an active encounter, the first column is empty, and the title block starts at x=104. In the lobby it was `82px 247px` and x=112.
- **Confirmed.** "Start the clock" is 85x65px with its label on three lines. A "?" sits at x=43, y=581, directly before "Short Rest" (x=77), and the next "?" follows it at x=204.
- **Confirmed.** The turn bar is `position: sticky; top: 64px; z-index: 30`, solid `rgb(19,25,52)`, no shadow, 343x62px, with a 137x44px "Next Turn". After a 1500px scroll it sat at y=64. One caveat the review does not make: with the page at the top, the bar starts at y=843, below the first phone screen.
- **Confirmed.** Both HP fields are named "HP amount". The page `h1` is "Initiative".
- No sideways overflow: `main` is 375px of content in 375px.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Turn bar, round, Up/Next, live region, combat log all good. A failed action looks like a success for 4 seconds, then is gone. |
| 2 | Match with the real world | 3 | "Steady" sits on a character at 31% HP with a crimson bar. "Turn cue", "Players see" need a second read. |
| 3 | User control and freedom | 3 | End Session and Remove are confirmed. A mis-applied hit has no undo; healing it back does not restore the temporary HP it ate. |
| 4 | Consistency and standards | 2 | Arial buttons beside Cinzel ones; an empty indent before the page title; two panel systems; failures raised as confirmations. |
| 5 | Error prevention | 2 | Damage and heal are 36x36px, 8px apart; five 24px inspiration pips 2px apart end 6px from the 36px Remove button. |
| 6 | Recognition rather than recall | 3 | "−" and "+" beside "HP" read well enough; their meaning and the "✕" are spelled out only in `title` tooltips. |
| 7 | Flexibility and efficiency | 2 | No way to collapse or reorder sections; the initiative order starts 936px down on a phone and 691px down at 1280x800. |
| 8 | Aesthetic and minimalist design | 2 | Empty Spells box first, a three-line primary button, orphaned "?" marks, six forms always open. |
| 9 | Error recovery | 2 | "Could not open the shop. Try again." arrives as a blue "i" toast that clears itself. |
| 10 | Help and documentation | 3 | Inline legend ("green is up, gold is next"), "?" on the clock and rests, plain empty lines. |
| | **Total** | **25/40** | **Acceptable** |

## What's Working

1. **The pinned turn bar.** `position: sticky; top: 64px; z-index: 30`, solid `rgb(19,25,52)`, no shadow, 343x62px, with a 137x44px "Next Turn" button. It stayed under the top bar through the whole scroll and it names both the current and the next combatant. One tap passes the turn and a live region says "Throk Ironjaw's turn. Lyra Moonwhisper is on deck."
2. **Colour is never alone on the cards.** The active card has a green frame and an "Up" chip (7.27:1); the next has a gold frame and "Next" (8.74:1); a bloodied bar turns crimson and prints "16/52" and "31%".
3. **The combat log writes the rule out:** "Took 30 damage, 4 absorbed by temporary HP. HP 42 → 16." A game master can audit a ruling from it.
4. **The dice roller** (reviewed under Modals) is the most characterful thing in the app.

## Priority Issues

**[P1] Failures in a live session are shown as confirmations**
- What: pressing Open Shop in demo mode raised "Could not open the shop. Try again." in the confirmation style: celestial hairline, "i" mark, 28px ✕, self-clearing after 4 seconds, spoken through `role="status"`. The reviewer counted about 18 such `notifications.notify(...)` calls; the second measurement found 31, across `session-mode`, `shop-panel`, `loot-panel`, `encounter-loader` and `main-content` (clock, date, location, rests and votes, sell, connect). The design system says a failure has a crimson hairline, a warning triangle and stays until dismissed.
- Why it matters: a game master who taps Open Shop and looks up at the table comes back to a screen with no shop and no message.
- Fix: change those calls to `notifications.error(...)`.
- Command: `harden`

**[P1] The session page has no order of importance on a phone**
- What: `main.scrollHeight` is 3717px in the lobby and 4638px with five combatants (375x812). Order: Spells (0), title, Campaign Clock, Party Location, Start Encounter, Initiative Order (title at y=936), enemy form, sound, Reward, Roll Log, Load an encounter, Open a shop, Prepare loot, Combat Log, Session Note. Each player card is about 318px tall (310px in the second measurement), so two fit on a screen. At 1280x800 the initiative table starts at y=691.
- Why it matters: principle 1 says time-to-answer beats completeness on session surfaces, and principle 3 says preparation and play are different jobs; this page is both at once.
- Fix: put the initiative order first, collapse Clock, Location, Shop, Loot and Reward to one-line disclosure rows (or a tab strip like the sheet's), and collapse Spells when it is empty.
- Command: `layout`

**[P2] A group of controls is unstyled**
- What: "Add Enemy" (93x28px, Arial 13px), "Mute turn cue" (95x26px, Arial 12px), "Upload sound", the "−" and "+" (36x36px, Arial 16px), "+XP" (49x36px, Arial 12px), the remove "✕" and the inspiration pips all compute to `font-family: Arial`. Selects are 28px tall, enemy fields 33px, checkboxes 18 to 20px. Every other button in the app is Cinzel 11px at 44px.
- Why it matters: the busiest row of the busiest screen is the one that looks unfinished, and it has the smallest targets.
- Fix: give `.btn-mini` and these plain buttons the `.btn sm` treatment and a 44px height on touch.
- Command: `polish`

**[P2] Small, crowded targets where mistakes cost most**
- What: damage and heal: 36x36px each at x=110 and x=152. Inspiration pips: 24x24px at x 48, 74, 100, 126, 152 (2px gaps). Remove from session: 36x36px at x=182, 6px after the fifth pip. Remove is confirmed, which saves it; damage is not, and has no undo.
- Command: `adapt`

**[P2] The page title is indented by an empty column**
- What: the header reuses the sheet's grid; at 375px its columns compute to `74px 255px` and the first is empty, so the eyebrow, "Initiative" and "5 combatants at the table" start at x=104 while every panel starts at x=16.
- Fix: one column here.
- Command: `layout`

**[P2] The clock row**
- What: "Start the clock" is 85x65px with its label on three lines. The "?" for Long Rest wraps to the start of the next row (x=43, y=581), directly before the Short Rest button (x=77), and the "?" for the clock follows Short Rest (x=204). A reader takes both for Short Rest's.
- Fix: keep each "?" inside a nowrap pair with its button, or move help to the panel header as the design system says.
- Command: `layout`

**[P2] "Steady" contradicts the bar**
- What: the chip reads "STEADY" when a character has no conditions; at 16/52 HP it sits under a crimson bar.
- Fix: drop the chip when there is nothing to report, or call it "No conditions".
- Command: `clarify`

**[P3] The page's `h1` is "Initiative"**
- What: the eyebrow carries the real state ("Live Session · Active · Round 1"). A screen-reader user lands on a page called Initiative that also holds shops and loot.
- Command: `clarify`

**[P3] Both HP fields are named "HP amount"**
- Fix: add the combatant's name, as the buttons beside them do.
- Command: `harden`

## Persona Red Flags

**Game master mid-combat (phone):** to load an encounter they scroll past Reward and the Roll Log; to open a shop they scroll about 2400px; the turn bar follows them, which is the saving grace. A hit applied to the wrong card cannot be undone.
**Game master mid-combat (laptop, 1280x800):** the first screen is Spells (0), the title, the clock and the location. The table they run from starts at the fold.
**One-handed phone user:** Next Turn is at the top of the screen (y 92 to 136), out of thumb reach on a tall phone, and it is the most-pressed control.
**Screen-reader or keyboard user:** buttons are well named ("Apply damage to Lyra Moonwhisper"), turn changes are announced. Section headings are mixed: `h2` for shop and loot, `h3` for the encounter loader, spans for the rest.
**First-time game master:** "Players see: No enemies" is the default with no explanation of what players see instead.

## Minor Observations

- In demo mode the game master's screen showed the whole-viewport turn frame (green, then gold) because the demo user also owns Lyra. The template ties it to the viewer's own combatant, so a real game master should not see it. Could not confirm.
- The roll log recorded the game master's roll under "Lyra Moonwhisper" and as 19 while the roller showed a total of 20; the roller says so ("The roll log shows the dice without the modifier.").
- The confirmation toast after a load ("Loaded Goblin Ambush (demo) into the session.") sat over the Reward checkboxes at y=690.
- Loaded goblins arrive with initiative 0 and are placed after the players without a prompt to roll for them.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: the shop's category control made the page pan sideways (P1).** `main` is 375px of content in 375px, the control wraps onto two rows, and the scan's `page-overflow` check reports nothing in three themes.
- **Fixed: "Next Turn" and whose turn scrolled out of view (P1).** The sticky turn bar holds the round, who is up, who is next and a 137x44px "Next Turn"; it sat at y=64 after a 1500px scroll.
- **Fixed: who is up was carried by frame colour only (P2).** The cards carry "Up" and "Next" chips in words.
- **Fixed: the two detector findings.** The combat-log straggler and the "End Session" pixel reading are not reported in any theme.
- **Remains: the session header is laid out by the character sheet's grid (P2).** `header.sheet-header` still carries the inline `grid-template-columns: 1fr auto`; the title block starts at x=104 on a phone. At 1280x800 the title now starts at the left edge (x=356, the column's own edge), so the desktop half of that issue is gone.
- **Remains: prep and settings controls sit inside the live board (P2).** "Players see", "Turn cue", "Mute turn cue", the volume slider, "Upload sound" and the enemy row are still in the initiative panel at 26 to 28px.
- **Remains:** the empty "Spells (0)" box as the first thing on the page (343x194px), the orphaned "?" on the clock row, "Initiative" as the page `h1`, five identical "HP amount" names, no undo for an HP change.
- **New in this review:** failures raised as confirmations (the failure toast did not exist on 2026-12-10, so this could not be seen then), and the page's order of importance, which the pinned bar softens but does not solve.
