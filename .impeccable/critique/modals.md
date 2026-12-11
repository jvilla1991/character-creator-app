Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Modals (re-score, 2026-12-11)

**Design Health Score: 29/40, Good.** 2026-12-10 scored 29/40; Phase 2 (2026-11-13) scored 23/40. Change since 2026-12-10: 0. Change since Phase 2: +6. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 0 (2026-12-10: 1). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. The total is the same as on 2026-12-10 while the one P1 of that date is fixed: this reviewer went further into the level-up dialog and found smaller problems inside it.

Earlier headlines for this surface. Phase 2: Three dialects; disabled buttons look enabled; Escape on 2-3 of ~10. 2026-12-10: Level-up nests a 220px spell list in a scrolling dialog.

## How it was reviewed

Browser, demo mode, all at 375x812 in midnight.
- Level-up ("Ascend a Level", opened on a level 7 Bard with the debug hook because no demo character had the experience for it): spent ability points, picked a spell, tried a second, switched on ELI5, left with "Not Yet". Text measured in vellum and candlelit, vellum looked at.
- Dice roller: built a roll, rolled, re-rolled, cleared.
- Join a campaign: empty, filled, wrong code.
- Confirm dialogs: Delete Campaign, End Session, Discard Character.
- Portrait: opened empty; no image was uploaded, so cropping, zoom and save were not exercised.
- Also seen: stat breakdown, Manage Party, the join-session picker.
- Not reached: rest votes, loot-split vote, rename. Desktop widths not walked for dialogs other than the wizard.

## Design Specificity Verdict

**LLM assessment:** One shell, used well: every dialog is labelled, traps focus, closes on Escape, has a 44x44px close button and opens with focus somewhere sensible. Confirm dialogs default to the safe button. The level-up dialog is the best piece of guidance in the app, with a footer that lists what is still owed and crosses items off as you go. The weak spots are inside it: small unlabelled steppers, and spell rows that give a name and a school and nothing else.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `portrait-dialog`, `dice-roller`): midnight 12 found, 10 allow-listed, 2 reported; vellum 12 found, 10 allow-listed, 2 reported; candlelit 12 found, 10 allow-listed, 2 reported. No `page-overflow` in any theme.

Reported, after the allow-list (the same as on 2026-12-10, none new):

- `nested-cards` on `div.rc`: Card inside card (both screens, all themes). Note: the class resource counter inside its panel; one element on the sheet behind each dialog, not part of the dialog.

The scan covers the portrait and dice dialogs only. Level-up, join, confirm and Manage Party are outside its click paths.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed.** Level-up steppers are 26x26px, text only ("−", "+"), with no `aria-label` (`level-up-modal.component.html:123`). "Average" is 91x25px, "Roll" 63x25px. The "Ability Scores / Feat" tabs are 177x31px and 96x31px. The ELI5 switch is 34x20px. The spell search is 279x32px.
- **Confirmed, with the cause.** A second spell ticked at "Spells 1/1" stays ticked. After two clicks, two checkboxes reported `checked` (Charm Monster and Compulsion), one row had the `is-selected` class and the counter read "SPELLS 1/1". Cause: `SpellPickerComponent.toggle()` returns without emitting when the limit is reached, so the bound `[checked]` value never changes and the browser keeps the tick it drew itself.
- **Confirmed.** Spell rows read name plus "Level 4 · enchantment" by default.
- **Confirmed in source.** The join error is a plain `div.modal-sub` with an inline crimson colour: no `role="alert"`, and the code field gets no `aria-invalid` or `aria-describedby`. The submit button is "Answer the Call". In the browser the button stays disabled until a character is chosen, so the error was not raised a second time.
- **Confirmed.** The level-up dialog is 345x715px and scrolls 1993px in 713px. It is the only scroll box: the spell list has `overflow: visible`. The footer is `position: sticky` and lists what is still owed. "Level Up" is disabled and points at the list with `aria-describedby`.
- **Confirmed.** Dice roller: 54x54px dice, 44x44px modifier steppers named "Lower the modifier by 1" and "Raise the modifier by 1", a live region, and a 44x44px close button that is a text "×".
- **Confirmed.** Manage Party: `.manage-list` scrolls 911px in 406px inside the dialog.
- The join dialog's select is 279x38px and lists 16 characters.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Level-up footer and "Spells 1/1" are good. A second spell can be ticked and stays ticked while the count says 1/1. |
| 2 | Match with the real world | 3 | "Answer the Call" for Join; "ELI5" as a switch label. |
| 3 | User control and freedom | 3 | Escape, ✕, Cancel everywhere. "Not Yet" drops level-up picks without a word. |
| 4 | Consistency and standards | 3 | One shell. The dice roller's close is a text "×"; controls range from 25px to 44px. |
| 5 | Error prevention | 2 | The over-limit tick; a live zoom slider with no image; a native select clipped at 279px. |
| 6 | Recognition rather than recall | 3 | Six pairs of "−" and "+" with no accessible names. |
| 7 | Flexibility and efficiency | 3 | Search, level filters, Average or Roll. The level-up body is 1993px in a 713px dialog. |
| 8 | Aesthetic and minimalist design | 3 | Calm and ordered. Portrait hint text sits on top of the silhouette. |
| 9 | Error recovery | 3 | "No campaign found for that invite code." is plain and inline, but is not announced or tied to the field. |
| 10 | Help and documentation | 3 | Footer reasons, the portrait hint, the roller's note about the log. |
| | **Total** | **29/40** | **Good** |

## What's Working

1. **The level-up footer.** With nothing done it reads "Spend both ability score points, or take a feat." and "Pick 1 more spell under Learn Spells." (13px, 8.15:1), with "Level Up" dashed and disabled. After two points it dropped the first line; after a spell it dropped the second and the button turned primary. The player always knows why the button is off.
2. **The summary at the top of level-up:** "Hit Points +7 (d8 avg +2 CON) → max 59", "Proficiency Bonus +3 (unchanged)", spell slots with "L4 1→2" framed. It shows what changes and what does not.
3. **Confirm dialogs.** `role="alertdialog"`, named for the act ("End the Session", "Discard Character"), buttons named for the outcome, focus on the safe one, 44 to 50px tall.
4. **The dice roller.** 54x54px dice, 44x44px modifier steppers, a result block ("20 Total / 1d20 19 / Modifier +1") and a live region ("Rolled 20. 1d20: 19. Modifier +1."). Focus returns to the dice button.

## Priority Issues

**[P2] Level-up controls are small and partly unnamed**
- What: ability "−" and "+": 26x26px, text only, no `aria-label`, so a screen reader hears "minus, plus" six times with no ability. HP method "Average" 91x25px, "Roll" 63x25px. "Ability Scores / Feat" tabs 177x31 and 96x31px. ELI5 switch 34x20px. Search 279x32px. All at 375x812.
- Fix: 44px steppers named "Add a point to Constitution", and the standard 44px segmented control.
- Command: `adapt`

**[P2] A ticked box that is not a pick**
- What: with "Spells 1/1" reached, a second spell was ticked. The counter stayed "1/1" and "Level Up" stayed enabled, but both checkboxes reported `checked`. The player sees two ticks and gets one spell, and cannot tell which.
- Fix: disable the other rows at the limit, or untick the older one.
- Command: `harden`

**[P2] Spell rows say too little by default**
- What: each row is name plus "Level 4 · enchantment". The one-sentence summary appears only after switching on "ELI5" (a 34x20px switch with a label many players will not know). The reviewer did not find a way to open the full text from a row.
- Why it matters: this is a permanent choice made from a title.
- Fix: show the one-line summary by default and rename the switch ("Plain summaries").
- Command: `clarify`

**[P2] The join error is silent and loose**
- What: "No campaign found for that invite code." is a plain `div` (14px, 5.78:1 midnight, 7.18:1 vellum, 6.15:1 candlelit). No `role="alert"`, no `aria-invalid` or `aria-describedby` on the code field, and focus stays on the button. The character list is a native select of all 16 characters; its chosen value is clipped at 279px ("Lyra Moonwhisper — Half-Elf Barc").
- Command: `harden`

**[P3] "Answer the Call"**
- What: the submit button in Join a Campaign. Flavour on the one button that should say what happens. "Join Campaign" would do.
- Command: `clarify`

**[P3] Portrait dialog**
- What: the zoom slider (a native range, 177x16px) is live before any image is chosen. "Choose an image to start." is drawn over the bottom of the placeholder silhouette. The roster preview truncates to "Lyra M…". The camera button that opens the dialog is 32x32px. The hint is good: "Drag the picture to place it inside the circle. JPG, PNG or WebP, up to 2 MB."
- Command: `polish`

**[P3] Close glyphs**
- What: the dice roller uses a text "×"; the other dialogs use a drawn icon.
- Command: `polish`

## Persona Red Flags

**First-time player:** level-up explains the numbers well, then offers twelve 4th-level spells by title.
**One-handed phone user:** "Not Yet" and "Level Up" are pinned at the bottom (y 694 to 738). The steppers are not thumb-sized.
**Game master mid-combat:** End Session and Remove are confirmed with the safe choice focused. Good.
**Screen-reader or keyboard user:** dialogs are named and trapped. Unnamed steppers and the silent join error are the gaps.

## Minor Observations

- Level-up was opened by a debug hook, so how a player normally reaches it (and the "deferred" prompt) was not seen.
- "Not Yet" closed the dialog with no toast; picks were dropped. Reasonable, since nothing was committed, but a returning player starts again.
- Manage Party has a second scroll area inside the dialog (911px in 406px).
- No text under 4.5:1 in level-up in any theme. "Discard Character" at 4.29:1 is noted under the wizard; the second measurement found that figure is its hover state, 5.78:1 at rest.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: level-up nested a 220px spell list inside a dialog that also scrolled (P1).** The dialog is now the only scroll box, the spell list flows in it, and the footer with "Not Yet" and "Level Up" is pinned. "Level Up" is disabled until the spell picks are made, with the reasons listed above it. What is left is length: 1993px of dialog on a phone.
- **Fixed: the dice roller had no modifier and no "again" (P2).** It has 44x44px modifier steppers, a re-roll, a live region and a 44x44px close button. The close glyph is still a text "×". Advantage and disadvantage were not checked.
- **Fixed: titles sat on top of the first label (P2).** In Join a Campaign the first label now starts 16px below the title.
- **Partly fixed: action rows scrolled out of reach on tall dialogs (P2).** Level-up has its own pinned footer. The shared `.modal-actions` rule in `styles.css` is still ordinary flow, so "Open a New Campaign" was not helped; that dialog was not re-measured.
- **Remains: create-campaign front-loads every option (P3).** Its template still asks for hue, three variant rules, a week system and a four-part start date in one pass, with placeholder-only labels on the date fields. Read from source, not opened.
- **Remains:** "Answer the Call", the zoom slider that looks live before an image is chosen.
- **New in this review:** the over-limit tick, the unnamed steppers, spell rows that give a title only, the silent join error.
