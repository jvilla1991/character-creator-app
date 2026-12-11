Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Character sheet (re-score, 2026-12-11)

**Design Health Score: 28/40, Good (bottom of band).** 2026-12-10 scored 27/40; Phase 2 (2026-11-13) scored 21/40. Change since 2026-12-10: +1 (noise). Change since Phase 2: +7. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 3 (2026-12-10: 2). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change.

Earlier headlines for this surface. Phase 2: Vellum tab bar 1.34:1; header buries vitals at 375px. 2026-12-10: 405px of header above every tab on a phone.

## How it was reviewed

Browser, demo mode, player role, character Lyra Moonwhisper (level 7 Bard).
- Phone 375x812 in midnight, vellum and candlelit. Desktop 1024x768 and 1280x800 in midnight.
- All eight tabs opened (Sheet, Spells, Inventory, Renown, Followers, Professions, Notes, Log).
- Opened: the Armor Class breakdown dialog, an inventory row's three-dot menu (Give, Drop), the sheet's own three-dot menu, the Conditions help, a spell-slot column. One note was added.
- Read from source, not seen: when the slot tracker offers "Spend a slot" (`spell-slot-tracker.component.html`), the conditions template, the notes component.

## Design Specificity Verdict

**LLM assessment:** This looks designed for this product. The gold-on-midnight vitals grid, the inscriptional labels, the dashed "worked out" underline under every derived number and the folded 44px header on the non-Sheet tabs are choices an unrelated product would not make. The weak points are all at phone size: a 4008px long Sheet tab, small tap targets on the numbers the screen invites you to tap, and a conditions panel whose two opposite states differ only by hue.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `sheet`, `sheet-spells`, `sheet-inventory`, `sheet-renown`, `sheet-followers`, `sheet-professions`, `sheet-notes`, `sheet-log`, `sheet-menu`): midnight 15 found, 10 allow-listed, 5 reported; vellum 15 found, 10 allow-listed, 5 reported; candlelit 15 found, 10 allow-listed, 5 reported. No `page-overflow` on any of the nine screens in any theme.

Reported, after the allow-list (the same five as on 2026-12-10, none new):

- `nested-cards` on `div.rc`: Card inside card (`sheet` and `sheet-menu`, all themes). Note: the class resource counter inside its panel; one element, repeated on every screen that shows the sheet behind a dialog.
- `tiny-text` on `span.spell-dc`: 11px body text (`sheet-spells`, all themes). Note: 11px is the floor, not below it; the detector's body-text threshold is stricter than The 11px Floor Rule.
- `wide-tracking` on `span.spell-dc`: letter-spacing 0.06em on body text (`sheet-spells`, all themes). Note: the same 11px label.
- `nested-cards` on `section.sst`: Card inside card (`sheet-spells`, all themes). Note: the spell slot strip inside the Spells panel.

**Checked by measurement (second sub-agent, after the review was read):**

- **Partly.** P1, tappable numbers. The boxes are the sizes the reviewer gives: skill modifiers 21x21px (29x21px for "+10") on rows 33px apart, ability scores 17x17px ("8" is 11x17px), the four vitals numbers 31 to 40px wide and 31px tall. But the claim "no padding halo" is wrong for two of the three. Skill and ability buttons carry an `::after` with `content: ""`, `position: absolute`, `inset: 0`, which stretches the hit area to the whole skill row (301x31px) and the whole ability card (94x114px). A hit test at three points across a row and across a card returned the button every time. Only the four vitals numbers have no halo. What is left of this issue: four vitals targets of 31px, and skill rows that are 31px tall with 2px between them.
- **Confirmed.** P1, condition chips. A player's tap sets class `immune`: text and border `rgb(111,168,114)`, 5.26:1. The DM-set style is `rgb(214,124,123)`, 5.01:1. Both have a 1px border, weight 400 and a 10px glow, no icon, no `aria-pressed`. The word "immune" is in a `.visually-hidden` span only. A second tap clears it.
- **Confirmed.** P1, page length. `main.scrollHeight` is 4008px at 375x812, 3319px at 1024x768 (one column) and 2296px at 1280x800. The vitals end at y=671.
- **Confirmed.** All 17 condition chips are 27px tall on a 33px row pitch with 6px between chips. The Conditions help button is 28x28px, the portrait camera button 32x32px, the eight tabs 43px tall.
- **Confirmed.** The dice button is 52x52px, fixed at x 309 to 361, y 694 to 746. The skill value column sits at x 313 to 334, under it.
- **Confirmed.** All 11 spell rows have `aria-expanded="true"` and each is followed by an empty `.spell-expand` of 301x16px with a 2px left border.
- **Confirmed.** The tab strip holds 684px of tabs in 375px. Notes starts at x=561. Tabs are Newsreader 13px.
- **Confirmed in source.** `pc-notes.component.html` renders a note's body and date only: no edit, no delete, no empty line.
- **Confirmed.** The player's exhaustion pips are `span.exhaustion-pip.readonly` with `aria-hidden`; "Only your DM can change it" is in a `.visually-hidden` span.
- The Sheet tab has three headings: one `h1` (the name), one `h2` (inside the Conditions help) and one `h3` ("Starting spells"). Panel titles are spans.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | "No session running", slot counts in words ("2 of 4 left"), HP bar. Add-note shows no saving state; Drop moves the row off screen with no message. |
| 2 | Match with the real world | 3 | D&D terms throughout. "ELI5" is internet slang on a fantasy sheet; "The trades of Azeroth" shows on a Half-Elf Bard. |
| 3 | User control and freedom | 3 | Drop is undone by Pick Up, Escape closes dialogs and returns focus. A saved note cannot be edited or deleted. |
| 4 | Consistency and standards | 3 | Tabs are Newsreader 13px, every other label is Cinzel 11px. Every spell row starts "expanded" with an empty body. Help says "Tap a number to set the level" where the player's pips are not buttons. |
| 5 | Error prevention | 2 | Tapping a condition marks immunity, not the condition; 27px chips 6px apart; skill rows 33px apart. |
| 6 | Recognition rather than recall | 3 | The dashed underline as "tappable" must be learned. Notes and Log sit off the tab strip at 375px. |
| 7 | Flexibility and efficiency | 2 | Sheet tab is 4008px tall on a phone (4.9 screens) with no jump links; three always-empty tabs sit between Inventory and Notes. |
| 8 | Aesthetic and minimalist design | 3 | Strong, restrained. Noise: the empty spell bodies, a full-width disabled Connect button on the first screen, the name printed twice 60px apart. |
| 9 | Error recovery | 3 | Failure copy read in source is specific ("Could not save the note. Your text is still here — try again."). Not seen live. |
| 10 | Help and documentation | 3 | "?" on Conditions, breakdown dialogs on every derived number. None on spell slots or prepared count. |
| | **Total** | **28/40** | **Good (bottom of band)** |

## What's Working

1. **Breakdown dialogs.** Armor Class opens a 345x427px dialog listing Unarmored 10, Dexterity +4, an "Unlabelled +1" line with its reason, and Total 15. Close button 44x44px, focus lands on Close and returns to the number on Escape. This is the product's best idea and it is executed cleanly.
2. **One action per inventory row.** Each row shows one 44px button (Equip, Unequip, Pick Up) and one 44x44px menu. The menu's destructive item is last, below a divider, in crimson, with a 44px row. Drop is reversible: the row moves to a "Dropped" group with Pick Up and focus follows it.
3. **Contrast holds in all three themes.** A walk of every text node in the main column found none under 4.5:1 in midnight, vellum or candlelit on the Sheet tab (lowest seen: inactive tab label 5.89:1 midnight, 6.26:1 vellum, 6.21:1 candlelit, all approximate).

## Priority Issues

**[P1] The clickable numbers are too small to tap on a phone**
- What (reviewer): skill modifier buttons measure 21x21px (29x21px for "+10") on rows 33px apart. Ability score buttons are 17x17px ("8" is 11x17px). The four vitals buttons (Armor Class, Initiative, Speed, Proficiency) are 31 to 40px wide and 31px tall. No padding halo. Viewport 375x812, all themes.
- Second measurement: Partly. The sizes are right, the "no halo" part is not. Skills and ability scores have a halo that makes the whole row (301x31px) or card (94x114px) the target. The four vitals numbers have none. Read this issue as: vitals targets of 31px, and skill rows 31px tall.
- Why it matters: the dashed underline invites a tap, and a player holding a phone in one hand will hit the row above or below, or nothing.
- Fix (reviewer): make the whole skill row the button (pad it to 44px), and give `.breakdown-btn` a 44x44px minimum hit area with a transparent pseudo-element. After the second measurement the part still to do is the vitals halo and the row height.
- Command: `adapt`

**[P1] Condition chips: "has it" and "immune to it" differ only by hue, and a player's tap means immunity**
- What: a tapped chip gets class `immune`: text and border `rgb(111,168,114)`, 5.26:1. The DM-set state gets `rgb(214,124,123)`, 5.01:1. Same border width, same weight, same 10px glow, no icon; the word "immune" is in a `.visually-hidden` span only.
- Why it matters: red against green is the commonest colour-vision confusion and here the two states are opposites. A first-time player who taps "Prone" because they fell over has silently declared immunity.
- Fix: print the state on the chip ("Prone · immune", a shield glyph for immune, a filled dot for has), and consider making the player's tap open a two-item choice or moving immunities to their own row.
- Command: `clarify`

**[P1] The Sheet tab is 4008px of scroll at 375px with no way to jump**
- What: `main.scrollHeight` 4008px against an 812px viewport. Vitals end at 670px; Coin Purse starts near 3000px; Background ends the page. At 1024x768 it is still one column, 3319px; only at 1280px does it become two columns (2296px).
- Why it matters: product principle 1 says "time-to-answer beats completeness". A player asked "how much gold do you have?" scrolls four screens.
- Fix: collapse Recommended Spells, Other Features and Background by default on a phone, or move Coin Purse up beside the vitals, or add a short in-tab jump row.
- Command: `layout`

**[P2] Chips are 27px tall, 6px apart**
- What: all 17 condition chips: height 27px, row pitch 33px. The help button is 28x28px. The portrait camera button is 32x32px. The eight tabs are 43px tall.
- Fix: 36px chips with 8px gaps at minimum, 44px tabs.
- Command: `adapt`

**[P2] The dice button covers values while scrolling**
- What: the fixed "Roll dice" button is 52x52px at x 309 to 361, y 694 to 746. At scroll offset 640px it sat over the Intimidation and Investigation modifier buttons. The right-hand value column of Skills is at x 313 to 334, directly under it.
- Fix: reserve a right gutter on a phone, or dock the dice button into the bottom tab bar.
- Command: `layout`

**[P2] Every spell row starts expanded with nothing inside**
- What: in demo mode each `.spell-toggle` has `aria-expanded="true"` and is followed by an empty `.spell-expand` 301x16px with a 2px left border, which draws a stray tick under all 11 spells. Tapping the name collapses it.
- Fix: do not render the expand block without content, and start rows collapsed.
- Command: `polish`

**[P2] Three tabs are empty for this character and push Notes and Log off the strip**
- What: the tab strip is 684px wide in a 375px viewport; Renown, Followers and Professions each hold one empty line. Notes starts at x=561.
- Fix: order the tabs by use (Sheet, Spells, Inventory, Notes, Log, then the rest) or fold the three into one "More" tab when empty.
- Command: `distill`

**[P2] A note cannot be edited or removed**
- What: the Notes template renders body and date only.
- Fix: add the row menu used in Inventory (Edit, Delete).
- Command: `harden`

**[P3] The Conditions help contradicts the player's screen**
- What: it says "Tap a number to set the level; tap the current level again to step back down" but the player's exhaustion pips are `span.readonly` with `aria-hidden`; "Only your DM can change it" exists only as hidden text.
- Fix: word the help by role and show the DM-only line visibly.
- Command: `clarify`

**[P3] "Professions" shows "The trades of Azeroth" on a Half-Elf Bard**
- What: an impression. Variant vocabulary leaking to a character whose campaign may not use it (product principle 4). The campaign setting could not be confirmed in demo mode.
- Command: `clarify`

## Persona Red Flags

**One-handed phone user at the table:** the bottom tab bar is in the thumb zone (y 760 to 812), good. The vitals numbers they want to tap are 31px. Gold is four screens down.
**First-time player:** taps "Poisoned" to record it, sees green, assumes it worked. "ELI5", "Save DC 15 · Spell Atk +7" and "Prepared 8 / 11" carry no explanation.
**Screen-reader or keyboard user:** panel titles are `<span class="panel-title">`, so the Sheet tab has one `h1` and almost no other headings to jump by. Chip state is announced (", immune"), which is better than what sighted users get. Chips carry no `aria-pressed`.
**Game master mid-combat:** not this screen.

## Minor Observations

- "Background & Story" title and "Spy · Chaotic Good" run together on one line at 375px (impression from the screenshot).
- A dropped row strikes through its name and type line but not its "magic · +1, sleep on crit" line.
- The Notes textarea has no visible label or placeholder and no "no notes yet" line; "Add" is the gold primary button in its dashed disabled state.
- Selecting a spell-slot column in demo mode opens a strip that only repeats the count ("1st-level slots: 2 of 4 left"). The Spend button exists in source behind `canSpend()`.
- "No other features yet — species traits, boons, and magic-item properties land here." is the one empty line here written as an aside, not as a next step.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: the 405px header above every tab (P1).** On the Spells tab the header is `.pc-header.compact`, 343x44px, and the first spell row starts at y=526 (it was y=798, under the tab bar).
- **Fixed: three equal buttons on every inventory row (P1).** The Inventory tab now has 16 buttons for 10 items (it had 30): one 44px action and one 44x44px menu per row. "Equipped" is its own group, first. Thieves' Tools and the Disguise Kit show no Equip. The "0 lb" readout is gone.
- **Fixed: no legend for proficiency marks (P2).** A `.skill-key` line reads "Proficient / Expertise".
- **Fixed: native scrollbars and a clipped tab strip at 1024px (P2).** `color-scheme` is `dark` on midnight, `scrollbar-color` is set, and the tab strip is 622px of tabs in 622px at 1024x768.
- **Fixed: "save" announced on all six ability cards.** `.ability-save` is now rendered on the 2 proficient abilities only.
- **Remains: Conditions is a wall of 17 chips and a player's tap means "immune" (was P2, now P1).** Nothing here changed; this review rates it higher.
- **Remains:** the Sheet tab's length (4,092px then, 4008px now), the dice button over the skill values, the empty `.spell-expand` under every spell, "The trades of Azeroth" on a non-Azeroth character, the name printed twice on a phone.
- **New in this review:** the vitals targets, the three empty tabs pushing Notes and Log off the strip, and notes that cannot be edited.
