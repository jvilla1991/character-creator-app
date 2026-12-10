Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Create-character wizard (re-score, 2026-12-10)

**Design Health Score: 24/40 — Acceptable.** Phase 2 (2026-11-13) scored 19/40; change: +5. P0 issues: 0 (Phase 2: 1). P1 issues: 3. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Off-palette violet; vellum ability labels 1.11:1; "+17" modifiers.

## How it was reviewed

Browser, demo mode, player role, "Create Character".
- Phone 375x812 midnight: all 9 steps walked end to end as an Elf Wizard with the Sage background (Identity, Species, Class, Background, Proficiencies & Languages, Ability Scores, Spells, Starting Equipment, Review), then Create.
- Desktop 1024x768 vellum: step 1 only.
- Candlelit not viewed.
- Source read: `create-character-modal.component.html` (shell) and the draft logic in the `.ts`.

## Design Specificity Verdict

**LLM assessment:** Half authored, half form-builder. The Starting Equipment step (two cards, "Option A Starter Kit" against "Option B 50 GP to spend at any shop"), the live ability maths ("15 +2 = 17 +3") and the spell rows that open to the full text with an "Add to Spells" button are specific to this game. The Species, Class and Background steps are flat accordions of 25-26 identical rows, and the top 200px of every step is chrome that carries a dead "2014 5e Coming Soon" toggle and a filter bar; that part could be any multi-step form.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `wizard`, `wizard-class`): midnight 2 found, 2 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 2 found, 2 allow-listed, 0 reported.
Nothing is reported after the allow-list.

**Checked by measurement (parent, after the review was read):**

- **Confirmed in source.** The footer's only buttons are Back / Cancel and Next (`create-character-modal.component.html:308`); the template has no close control.
- **Confirmed in source.** A Material slide toggle labelled "2014 5e rules (Coming Soon)" opens the template, above every step.
- Not re-measured by the parent: the chrome heights, the position of the spell tally and the nested scroll in the species card. The reviewer's figures stand unverified.
- Phase 2 headline: the detector reports 0 findings on both wizard screens in vellum, and the "+17" modifier bug was fixed in fix #6. Only steps 1 and 2 are scanned.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Dots with ✓, gold selected row, "2/2 chosen", live "= 17 +3"; but the step name exists only for screen readers, the step count jumps from 8 to 9 after picking a caster, and the spell tally ("0/3 cantrips · 0/6 spells") sits at y=4207 of a 4,243px list. |
| 2 | Match with the real world | 3 | 2024 PHB terms throughout ("Origin feat", "Standard Array"); "Content sources / Base Game" is product language, and "2024 PHB … 2014 5e Coming Soon" advertises a ruleset the product says it does not follow. |
| 3 | User control and freedom | 2 | After step 1 the footer is Back / Next only and the full-screen phone dialog has no ✕; the way out is Back up to 8 times. Review has per-section Edit, and a draft autosaves to localStorage. |
| 4 | Consistency and standards | 2 | Two source filters with different names (global "Base Game / World of Warcraft / Arcana Unleashed", then on Background "Player's Handbook / Heroes of Faerun / Forge of the Artificer / Arcana Unleashed"); Background is grouped under headings, Species and Class are not; class spells are picked by expand + "Add to Spells" while the feat's spells on the same step use native 18px checkboxes; a Material slide toggle and `matTooltip` appear nowhere else. |
| 5 | Error prevention | 3 | Next stays dashed until the step's required choice is made; skills already granted by the background are locked; but the Spells step lets Next through with 1 of 9 picks and the Review does not flag it, and Cancel on step 1 discards the draft with no confirm. |
| 6 | Recognition rather than recall | 2 | Nine numbered dots with no labels; choosing among 25 classes shows only "HIT DIE d6 · SAVING THROWS INT, WIS"; locked skills are blue chips with no word on why. |
| 7 | Flexibility and efficiency | 2 | Spell search and level filters exist; dots are not clickable, there is no "take the recommended spells" action, and each spell costs two taps (open, Add). |
| 8 | Aesthetic and minimalist design | 2 | Ruleset row (58px) + content sources (80px) + dots (60px) + footer (75px) leave 539 of 812px for the step; flat lists of 26 species and 25 classes. |
| 9 | Error recovery | 2 | A dashed Next never says what is missing (the only cue is the "*" on a heading); no error state could be produced, so wording of real failures is unverified. |
| 10 | Help and documentation | 3 | A one-line purpose under most step titles, full spell text before adding, "Recommended" explained in words; the ruleset bar's explanation is tooltip-only. |
| | **Total** | **24/40** | **Acceptable** |

## Cognitive Load

Failed checklist items: 4 of 8 (high).
- **Chunking**: 26 species, 25 classes, 26 backgrounds, 52 spells in single lists.
- **Minimal choices**: the same four lists.
- **Working memory**: the spell quota is stated at the top and counted at the bottom; duplicate names ("Dwarf", "Elf", "Gnome", "Human", "Orc" appear twice, base and World of Warcraft) must be told apart by a small tag.
- **Single focus**: two filter bars and a disabled ruleset switch compete with the one decision each step asks for.
Decision points over 4 options: Species (26), Class (25), Background (26), Spells (52), skills (6, fine as chips).

## What's Working

1. **The footer is in the thumb zone and never moves.** Back / Next are 168x48 each, pinned, with Next turning from dashed to the gold primary the moment the step is satisfied.
2. **Choosing teaches.** A spell row opens to its description, range, duration and cantrip upgrade before the "Add to Spells" button; a species opens to size, speed and every trait; the ability step shows base, bonus, total and modifier on one line.
3. **Interruption-proof.** The wizard snapshots to localStorage on every step and restores after a disconnect; Create lands directly on the new sheet with a "Join Campaign" button as the next step.

## Priority Issues

**[P1] No exit from the wizard after step 1 on a phone**
- What: steps 2-9 show only Back and Next; the dialog has no ✕ (0 close buttons in `.modal.wizard`); Escape works but a phone has no Escape.
- Why it matters: a player who opened it by mistake at the table, or who wants to check their existing sheet, is held in a full-screen dialog.
- Fix: a ✕ in the header row on every step ("Your draft is kept"); keep Cancel = discard on step 1 but confirm it when the draft is dirty.
- Command: `harden`

**[P1] Fixed chrome takes a third of the phone screen, and the first row of it is a dead control**
- What: "2024 PHB [disabled switch] 2014 5e COMING SOON" (58px) and "CONTENT SOURCES" with three 26px checkbox pills (80px) sit above the dots on every step. The Material switch is nearly invisible and its explanation is a `matTooltip`.
- Why it matters: 539px of 812 remain for 26-row lists; the bar advertises a feature the product has ruled out and offers a filter most players set once or never.
- Fix: delete the ruleset bar; move content sources into step 1 (or a "Sources" link on the steps that use them); merge the stepper into one line: "Step 3 of 9 · Class".
- Command: `distill`

**[P1] The spell tally is at the bottom of a 4,200px list, and Next does not care**
- What: "Select 3 cantrips and 6 spells" is stated at the top; "0/3 cantrips · 0/6 spells" is printed after the last spell; nothing is sticky. Next is enabled with 1 of 9 chosen and Review lists "CANTRIPS Acid Splash" without comment.
- Why it matters: a first-time wizard player will leave creation with one cantrip and no spellbook and find out in their first combat.
- Fix: a sticky tally under the filter row ("Cantrips 1/3 · Spells 0/6"); on Next with picks missing, a plain confirm ("You still have 2 cantrips and 6 spells to pick. Continue anyway?"); a "Use recommended" button.
- Command: `clarify`

**[P2] Long flat lists with nested scrolling**
- What: Species is 26 rows of 343x46 with base and World of Warcraft entries in one run; opening Elf shows a `.species-detail` box 218px tall holding 448px of content, a scroll region inside the scrolling step. A new step also inherits the previous step's scroll offset (Background opened at `scrollTop` 421, title off-screen).
- Why it matters: a thumb scroll lands in the wrong region; the user arrives mid-list without the step title or its helper line.
- Fix: section headers per source (as Background already does) with World of Warcraft collapsed unless enabled; let the detail card grow to full height; reset `.wizard-body` scroll on step change.
- Command: `layout`

**[P2] The dots do not say where you are**
- What: 8-9 numbered circles, `aria-hidden`, not tappable; the title area shows the step's instruction ("CHOOSE A SPECIES *") but step 1's title is "CREATE A CHARACTER" directly on top of "CHARACTER NAME *" with a 4px gap.
- Why it matters: "how much is left" is the first question in a 9-step flow; and after the review a user cannot jump to a step except through Edit.
- Fix: "Step 3 of 9 · Class" as text with a thin progress bar; make completed steps tappable.
- Command: `clarify`

## Persona Red Flags

**Jordan (first-timer)**: class choice shows only hit die and saves, with no line on what a Wizard does; blue locked "Arcana / History" chips next to "0/2 chosen" look pre-selected; "Elven Lineage: Drow, High Elf, Wood Elf" is listed but there is nowhere to choose one; "Roll dice SOON" and "2014 5e Coming Soon" are two dead ends.
**Casey (phone, interrupted)**: 200px of chrome; nested scroll in the species card; filter tabs "ALL / CANTRIP / 1ST" are 25px tall and the spell search is 141x28; the draft restore is the saving grace.
**Sam (screen reader / keyboard)**: selection state on list rows is colour and border only (no `aria-pressed` / `aria-selected` on `.class-pick` or `.spell-pick`); locked skill chips are `disabled` with no accessible reason; the step region is announced ("Step 5 of 9: Proficiencies and Languages"), which is good.

## Minor Observations

- The Player field on step 1 is an empty, disabled, dashed input with no explanation.
- Review right-aligns every value, including three-line trait lists; "PROF BONUS" wraps in the stat row.
- Language selects truncate their own placeholder ("— choose a langua").
- Desktop: the dialog is 520px wide and holds in vellum; the disabled ruleset switch renders as a faint empty rectangle.
- After Create there is no toast; the sheet itself is the confirmation, and the new character is not scrolled into view in the roster.

## Questions to Consider

- Would anyone miss the ruleset bar if it were gone tomorrow?
- Should a first-time player be able to leave creation with one cantrip and no spells?
