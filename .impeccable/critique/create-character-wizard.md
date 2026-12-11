Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Create-character wizard (re-score, 2026-12-11)

**Design Health Score: 28/40, Good (bottom of band).** 2026-12-10 scored 24/40; Phase 2 (2026-11-13) scored 19/40. Change since 2026-12-10: +4. Change since Phase 2: +9. P0 issues: 0 (2026-12-10: 0, Phase 2: 1). P1 issues: 1 (2026-12-10: 3). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. +4 is outside that range: this is one of the two surfaces that moved.

Earlier headlines for this surface. Phase 2: Off-palette violet; vellum ability labels 1.11:1; "+17" modifiers. 2026-12-10: No exit after step 1 on a phone; dead ruleset bar.

## How it was reviewed

Browser, demo mode, player role, opened from the drawer's "Create Character".
- Phone 375x812 in midnight: all nine steps walked with a made-up character (Human, Wizard, Sage, Standard Array, kit A): Identity, Species, Class, Background, Proficiencies and Languages, Ability Scores, Spells, Starting Equipment, Review. Create was not pressed.
- Left part-way with the ✕ (draft kept), reopened (resumed on Review), then pressed Cancel on step 1 (discard confirmation) and discarded.
- Vellum: Review and Spells steps looked at, every text node measured. Candlelit: Spells step measured, not looked at.
- Desktop 1024x768 and 1280x800: Spells step.
- Not done: adding a spell (a spell row was opened and read, none was picked), Point Buy, the Buy Your Own gold option, a non-caster path, a World of Warcraft class.

## Design Specificity Verdict

**LLM assessment:** This is a designed flow. It prevents the usual mistakes instead of reporting them: a score used once leaves the other lists, a skill the background already gives is locked in the class list, the second bonus cannot repeat the first. Leaving is safe and says so. Where it is weak is content and reach: the class step tells a new player almost nothing about the class they are choosing, and the Review step shows 1116px of summary through a 340px window with empty space under it.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `wizard`, `wizard-class`): midnight 2 found, 2 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 2 found, 2 allow-listed, 0 reported. No `page-overflow` in any theme.
Nothing is reported after the allow-list. Only steps 1 and 2 are scanned.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed.** P1, the class step. The opened Wizard row shows a `.detail-card` of 339x93px holding two facts: "Hit Die d6" and "Saving Throws INT, WIS". The step has 25 rows and one line of help. The template (`class-step.component.html`) prints a blurb only for hero classes.
- **Confirmed in source.** `.review-scroll` has `max-height: 340px; overflow-y: auto` (`review-step.component.scss:41`). The Review step was not walked a second time.
- **Confirmed.** The Human card shows a "SIZE" label with no value, and "Skillful" with no text. The card is a second scroll box: 272px of content in 218px.
- **Confirmed.** The chosen species and class rows carry class `active` only: no `aria-pressed`, `aria-checked` or `aria-expanded`. One exception the review misses: the species skill picks for World of Warcraft species do set `aria-pressed` (`proficiencies-step.component.html:81`).
- **Confirmed.** A disabled Next has no `aria-describedby` and no reason text.
- **Confirmed.** The ✕ is 44x44px at y=9 and is named "Close. Your draft is kept." Closing raised "Draft kept. Create Character picks up where you left off." and reopening resumed on the step that was left. Cancel on step 1 asks "Discard Character", with focus on "Keep Editing". After discarding, focus was on the page body.
- **Partly.** "Discard Character" at 4.29:1 is the hover state. At rest the label is `rgb(214,124,123)` on `rgb(19,25,52)`, 5.78:1. `.btn.danger:hover` adds a 20% crimson fill, which gives `rgb(58,45,66)` and 4.30:1. A phone has no hover.
- **Partly.** "The dialog fills a phone properly (375x812)" holds for steps 2 to 9. On step 1 (Identity) the dialog is 281px wide, from x=47 to x=328, with Cancel and Next at 120x48px each. Its host element sizes to its content inside a centring backdrop. The review does not mention this.
- **Consistent with source, not re-measured in the browser.** The spell filter chips at 25px tall: `.spell-level-tab` has `padding: 4px 10px` and 11px text. The spell counter sits in a `position: sticky` bar.
- The wizard header is 62px tall at 375px. There is no Material toggle in the dialog.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Step dots, ticks, "0/2 chosen", "Cantrips 0/3". Dots carry numbers only; the count changes from 8 to 9 after a class is picked. |
| 2 | Match with the real world | 3 | Tabletop terms used correctly. "Content Sources" and "Option A / Option B" are system words. |
| 3 | User control and freedom | 3 | Draft kept on close, discard is confirmed, Back everywhere. Edit from Review drops into the step with only Back and Next. |
| 4 | Consistency and standards | 3 | Filter chips are 25px tall where every other control is 44px; native selects beside custom pick rows. |
| 5 | Error prevention | 3 | Strong constraint handling. A disabled Next gives no reason. Review prints ", 30 ft." for a missing size. |
| 6 | Recognition rather than recall | 3 | One row opens at a time, so comparing two of 26 species is from memory. |
| 7 | Flexibility and efficiency | 2 | No search or filter on 26 species, 25 classes, 26 backgrounds. Step dots are not links. |
| 8 | Aesthetic and minimalist design | 3 | Calm. The Content Sources row repeats on four steps and costs 80px each time. |
| 9 | Error recovery | 3 | The missing-spells warning is specific and offers two ways on. Required fields have no message at all. |
| 10 | Help and documentation | 2 | Wizard, as a class, is described as "Hit die d6, Saving throws INT, WIS". |
| | **Total** | **28/40** | **Good (bottom of band)** |

## What's Working

1. **Constraint handling.** After STR 8 and DEX 14 the CON list offered only 15, 13, 12, 10. The "+1 bonus" list showed INT as disabled once INT took the +2. Arcana and History, granted by Sage, appear in the Wizard skill list as locked chips. Totals update inline ("+2 = 17 +3").
2. **Leaving.** The ✕ is named "Close. Your draft is kept.", a toast confirms "Draft kept. Create Character picks up where you left off.", and reopening returned to step 9 with every choice intact. Cancel on step 1 asks first: "Discard Character ... Keep Editing / Discard Character", focus on Keep Editing.
3. **The spells warning.** Pressing Next with nothing picked gave "Still to pick: 3 cantrips, 6 spells, 2 cantrips for Magic Initiate (Wizard) and 1 spell for Magic Initiate (Wizard). Keep picking, or press Continue Anyway to go on without them." (14px, 11.91:1) and the button changed to "Continue Anyway". The same sentence is repeated on Review with "Use Edit to add them."
4. **Size.** From step 2 on the dialog fills a phone (375x812, pinned 44 to 56px footer buttons) and is a centred 520px card at 1024 and 1280px.

## Priority Issues

**[P1] The class step does not describe the classes**
- What: the opened Wizard row shows a 91px card with two facts: "Hit die d6" and "Saving throws INT, WIS". The step's one line of help is "Your class sets your hit points, fighting style, and saving throw proficiencies." There are 25 rows. Species and backgrounds do get trait text.
- Why it matters: class is the largest decision in the flow and the one a first-time player knows least about; they must leave the app to make it.
- Fix: one sentence of role per class ("A scholar of magic. Fragile, with the widest spell list.") plus primary ability and armour, in the same card.
- Command: `onboard`

**[P2] Review is read through a letterbox**
- What: at 375x812 `.review-scroll` has `max-height: 340px` and holds 1116px of content. It ends at y=559; the footer starts at y=738. That is 179px of empty dialog under a list showing less than a third of itself, and a second scroll area inside the dialog.
- Fix: remove the fixed height and let the wizard body scroll.
- Command: `layout`

**[P2] Missing data is printed as punctuation**
- What: Review shows "Size / Speed: , 30 ft." and the Human card on step 2 shows a "Size" label with no value. "Skillful" is listed as a trait with no text. Review lists "Dagger" where the kit says "Dagger ×2". A player reads the Review screen as the truth about their character.
- Fix: hide empty parts, and carry quantities through.
- Command: `harden`

**[P2] Edit from Review has no way straight back**
- What: "Edit" on Spells opened step 7 with a "Back" and "Next →" footer and no "Back to Review". Next was not pressed to see where it leads; if it walks forward, a name fix on step 1 costs eight presses.
- Fix: when a step is entered from Review, make the primary button "Save and Return to Review".
- Command: `clarify`

**[P2] Small targets on the spells step**
- What: filter chips: "All" 49x25px, "Cantrip" 89x25px, "1st" 46x25px. Search field 141x28px (236x25px at 1024). Ability selects are 72x36px and language selects 167x38px. The pick rows beside them are 343x46px.
- Command: `adapt`

**[P2] Selection is visual only**
- What: chosen species, class, background, skill chips and the equipment card are marked by an `active` class and a gold border (for example `rgb(212,176,106)` against `rgb(42,52,100)`). None has `aria-pressed`, `aria-checked` or `aria-expanded`. A screen-reader user hears 26 identical buttons and cannot tell which one is chosen or open.
- Command: `harden`

**[P2] A disabled Next explains nothing**
- What: on each step Next is dashed and disabled until the step is complete, with no text and no `aria-describedby`. Required parts are marked with "*" only. On step 5 a player with two skills chosen and one language left has to work out what is missing.
- Fix: a one-line reason beside the button ("Choose 1 more language").
- Command: `clarify`

**[P3] Step dots**
- What: nine circles holding a number or a tick. They are not buttons, have no visible names, and the hidden label ("Step 4 of 9: Background") is the only place the step is named apart from the heading. The total changes from 8 to 9 when a spellcasting class is chosen.
- Command: `clarify`

**[P3] Discard dialog details**
- What: the name runs into the sentence ("Testa Quillfeather Everything chosen for this character so far is thrown away."). "Discard Character" is 11px Cinzel at 4.29:1 on a tinted `rgb(58,45,67)`; the second measurement found that tint is the hover state, and the label is 5.78:1 at rest. After discarding, focus fell to the page body.
- Command: `polish`

**[P3] The Player field**
- What: it is disabled and empty in demo mode; the reason ("Your characters are listed under your username") is in a `title` tooltip only.
- Command: `clarify`

## Persona Red Flags

**First-time player:** gets real help on species and backgrounds, none on class, and one line of orientation on spells. 20 cantrips and a long 1st-level list (the step is 4333px tall on a phone) with three "Recommended" marks to lean on; that mark is good.
**One-handed phone user:** Back and Next are pinned at the bottom in reach. The ✕ is top right at y 9 to 53, 44x44px.
**Screen-reader or keyboard user:** dialog is labelled "Create a character", step changes have a hidden "Step N of 9" label, focus starts in the name field. Selection state is not exposed (above).
**Game master mid-combat:** not their screen.

## Minor Observations

- The spell counter line ("Cantrips 0/3 · Spells 0/6") sits in a sticky parent and stayed at y=106 after scrolling 1500px. Good.
- The "C" and "R" badges on spell rows (19x19px, 8.78:1) have no `title` and no accessible name. Concentration and ritual, presumably.
- Vellum and candlelit: no text under 4.5:1 on the Review and Spells steps. Next is 9.99:1 in vellum, 10.81:1 in midnight.
- Content Sources differ by step: "Base Game / World of Warcraft / Arcana Unleashed" on four steps, "Player's Handbook / Heroes of Faerun / Forge of the Artificer / Arcana Unleashed" on Background. Two names for the same base book.
- From the second measurement, not in the review: step 1 is 281px wide on a 375px phone, with 47px of dimmed page on each side, and its two footer buttons are 120px wide where every later step has 168px.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: no exit after step 1 on a phone (P1).** A 44x44px ✕ named "Close. Your draft is kept." is in the header on the steps checked (1 and 3; the reviewer used it on step 9); the draft is kept and a toast says so; Cancel on step 1 now confirms.
- **Fixed: about 200px of fixed chrome led by a dead switch (P1).** The header is 62px. The "2014 5e Coming Soon" switch is gone (no Material toggle in the dialog). The source filter is 343x58px and scrolls with the steps it filters.
- **Fixed: the spell tally under a 4,200px list, and Next letting 1 of 9 picks through (P1).** The reviewer saw the counter stay at y=106 through a 1500px scroll, the "Still to pick" warning with "Continue Anyway", and the same sentence on Review. The second sub-agent checked the sticky bar and the `role="status"` counter in source only.
- **Partly fixed: long flat lists with nested scrolling (P2).** A new step now opens at the top (`scrollTop` 0 on step 3; `scrollToTop()` runs on every step change). The species card is still a scroll box inside the scrolling step (272px in 218px), and species and classes are still flat lists of 26 and 25.
- **Remains: the dots do not say where you are (P2, now P3).** Still numbers only, not buttons, with the step named in hidden text.
- **Remains:** a class described by hit die and saves (noted under Jordan on 2026-12-10, now the P1), the 25px spell filter chips, selection state not exposed, a disabled Next with no reason.
- **Not re-checked:** whether Create raises a toast or scrolls the roster to the new character. Create was not pressed in either pass.
