Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Character sheet (re-score, 2026-12-10)

**Design Health Score: 27/40 — Acceptable (top of band).** Phase 2 (2026-11-13) scored 21/40; change: +6. P0 issues: 0 (Phase 2: 0). P1 issues: 2. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Vellum tab bar 1.34:1; header buries vitals at 375px.

## How it was reviewed

Browser, demo mode, player role, character Lyra Moonwhisper (L7 Bard).
- Phone 375x812, midnight: all 8 tabs (Sheet, Spells, Inventory, Renown, Followers, Professions, Notes, Log), the "More actions" menu, a Drop on an inventory row.
- Phone 375x812 vellum (Sheet tab, top and Skills/Conditions) and candlelit (Sheet tab top).
- Desktop 1024x768 midnight (Sheet tab).
- Source read: `character-sheet.component.html`, `vitals-strip`, `panels/spellbook-panel`, `panels/conditions-panel`.

## Design Specificity Verdict

**LLM assessment:** Authored for this product. The vitals grid (HP with the crimson-to-gold bar, AC, Initiative, Speed, Proficiency, Hit Dice) in Cinzel numerals over the sigil ground, the slot strip with "2/4" counts, the dashed "Connect" beside a plain-text "No session running", and the drop-cap background story could not be lifted into another app unchanged. Where it turns generic is the long tail: the Inventory tab is a stack of three equal grey buttons per item, and the Conditions panel is an undifferentiated wall of 17 pills.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `sheet`, `sheet-spells`, `sheet-inventory`, `sheet-renown`, `sheet-followers`, `sheet-professions`, `sheet-notes`, `sheet-log`, `sheet-menu`): midnight 30 found, 25 allow-listed, 5 reported; vellum 30 found, 25 allow-listed, 5 reported; candlelit 30 found, 25 allow-listed, 5 reported.

Reported, after the allow-list:

- `nested-cards` on `div.rc`: Card inside card (all themes). Note: the class resource counter inside its panel; one element, repeated on every screen that shows the sheet behind a dialog.
- `tiny-text` on `span.spell-dc`: 11px body text (all themes). Note: 11px is the floor, not below it; the detector's body-text threshold is stricter than The 11px Floor Rule.
- `wide-tracking` on `span.spell-dc`: letter-spacing: 0.06em on body text (all themes). Note: 11px is the floor, not below it; the detector's body-text threshold is stricter than The 11px Floor Rule.
- `nested-cards` on `section.sst`: Card inside card (all themes). Note: the spell slot strip inside the Spells panel.

**Checked by measurement (parent, after the review was read):**

- **Confirmed.** At 375x812 the sheet header ends at y=405 (320px tall under the 85px top bar). On the Spells tab the first spell row starts at y=798, below the pinned tab bar at y=760, so a player sees no spell without scrolling.
- **Confirmed.** The Inventory tab shows 30 Give / Equip / Drop buttons for 10 items, each 89 to 96px wide and 38px tall.
- **Confirmed.** `.ability-save` is hidden with `opacity: 0` on 4 of 6 ability cards and carries no `aria-hidden`, so a screen reader hears "save" on all six.
- No sideways overflow on the Sheet tab at 375px (`main` 367 of 367).
- Phase 2 headline: the vitals now sit in the first phone screen, and the detector reports no contrast finding on any sheet tab in vellum.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | "No session running" + dashed Connect and "2 of 4 left" are exemplary; dropping an item gives no toast/announcement, and the phone tab bar gives only a clipped "FOL" as a hint that 4 more tabs exist. |
| 2 | Match with the real world | 3 | PHB wording throughout, but "Equip" is offered on Potion of Healing and Thieves' Tools, the toggle is labelled "ELI5", and a Half-Elf Bard's Professions tab opens with "The trades of Azeroth". |
| 3 | User control and freedom | 3 | Drop is staged (Drop, then crimson "Discard"), menu closes on Escape; but the way to take a dropped item back is the unrelabelled "Equip" button. |
| 4 | Consistency and standards | 3 | Disabled "Give" on a dropped row is faded to `opacity: .45` with a solid border, against the system's own dashed/no-opacity rule that "Connect" and "Add" follow; native white scrollbars on the dark themes at desktop. |
| 5 | Error prevention | 3 | Delete sits last, below a divider, in the menu; but a player's tap on a condition chip marks "immune" (green), not "has it", and Give / Equip / Drop are three same-weight 38px buttons 8px apart on every row. |
| 6 | Recognition rather than recall | 2 | Skill dots come in three unexplained states (hollow, gold, blue) with no legend; "save" tag on DEX/CHA is the only save cue; 4 of 8 tabs are off-screen at 375px and 2 (Notes, Log) at 1024px. |
| 7 | Flexibility and efficiency | 2 | The Sheet tab is 4,092px tall on a phone with no in-page jump; spell search and school filter exist, nothing equivalent for inventory; no shortcuts. |
| 8 | Aesthetic and minimalist design | 2 | The 420px hero header (portrait, 2-line name, XP, Connect) repeats above every tab, so tab content starts at 52% of a phone screen; 17 inactive condition pills and 30 inventory buttons for 10 items. |
| 9 | Error recovery | 3 | Cast blocks render as inline strips with the reason and "Cast anyway" (source); not observable in demo, no failures were produced live. |
| 10 | Help and documentation | 3 | "?" context help on Conditions and tappable breakdowns on AC/skills are right-moment help; several rules still live only in `title` ("Give this whole stack", "Remove this item for good", "Double-click to rename", XP and hit-dice tooltips), which a phone never shows. |
| | **Total** | **27/40** | **Acceptable (top of band)** |

## Cognitive Load

Failed checklist items: 3 of 8 (moderate).
- **Chunking**: Conditions shows 17 pills in one group; Skills is 18 rows with no grouping by ability.
- **Minimal choices**: 8 tabs; 17 condition pills; 3 actions on each of 10 inventory rows (30 buttons on one screen-and-a-half).
- **Progressive disclosure**: every spell is expanded by default (`expandedSpells[name] !== false`), so a caster's Spells tab opens at full length; Recommended "starting spells for a new Bard" is shown to a level 7 character.
Decision points with more than 4 options: tab bar (8), condition pills (17 + 6 exhaustion pips + inspiration), school filter (7, in a select, fine).

## What's Working

1. **The first phone screen answers the table's questions.** HP 42/52 +4 with its bar, AC 15, Initiative +4, Speed 30 ft, Proficiency +3, Hit Dice 7/7 d8 all sit above the fold in 30-32px Cinzel numerals. That is the right hierarchy for a glance between turns.
2. **Disabled states explain themselves in text.** "No session running" beside a dashed Connect; "2 of 4 left" beside each spell level; "No factions yet. Your DM can add factions for this campaign." No reliance on hover.
3. **Touch engineering is real.** Ability cards and skill rows carry `::after` halos that make the whole 89x112 card / 293x31 row the target; menu items are 226x44; the tab bar is pinned to the bottom (thumb zone) and scrolls the active tab into view. All three themes hold: vellum and candlelit keep the ramp and the HP bar reads in each.

## Priority Issues

**[P1] The hero header takes 420px above every tab on a phone**
- What: portrait (80px) + "PLAYED BY ALICE" + two-line 32px name + species line + Level/XP bar + "No session running" + full-width Connect all render before the tab panel on Spells, Inventory, Notes, Log, etc. Tab content starts at y=420 of 812.
- Why it matters: a player who taps SPELLS between turns sees the slot strip and nothing else; the first spell row is below the fold, and the bottom tab bar plus the 52px dice button eat another 100px. Time-to-answer is the stated priority.
- Fix: on phones collapse the header to one sticky row on non-Sheet tabs (36px portrait, name, level chip, a small Connect), or scroll the tab panel to the top of the viewport on tab change.
- Command: `layout`

**[P1] Inventory rows are three equal buttons, one of them destructive, and "Equip" is offered where it makes no sense**
- What: each item prints Give (89x38) / Equip (96x38) / Drop (92x38) at identical weight, 8px apart; a Potion of Healing x3 and Thieves' Tools get "Equip"; equipped items are not grouped (Studded Leather sits 4th, between unequipped weapons); the header shows "0 lb".
- Why it matters: 10 items cost about 1,200px of scroll, the equipped set (what a player is asked about mid-fight) cannot be read at a glance, and a mis-tap on Drop is one thumb-width from Equip.
- Fix: make Equip/Unequip the single visible action, move Give and Drop into a per-row overflow; sort or section "Equipped" first; hide Equip for consumables/tools; drop the "0 lb" readout when no weights exist.
- Command: `distill`

**[P2] Conditions is a wall of 17 inactive pills, and a player's tap means "immune"**
- What: 17 uppercase pills (27px tall, no touch halo) + 6 exhaustion pips + inspiration pips always show; for a player a tap toggles the green "immune" state, the red "has it" state is DM-only. Only the "?" explains this.
- Why it matters: "what am I suffering from" should be a one-glance answer; with nothing active the panel is pure noise, and a player who taps POISONED after the DM says "you're poisoned" silently marks themselves immune.
- Fix: show active (and immune) conditions as chips and collapse the rest behind "Add condition"; for a player label the action ("Mark immune") or make the pills non-interactive with the immune toggle inside the "?" dialog.
- Command: `distill`

**[P2] Proficiency marks have no legend**
- What: skill dots are hollow / gold / blue (Deception +10 and Persuasion +10 are blue, i.e. expertise), and ability cards carry an 11px "save" tag. Nothing on screen says what the colours mean.
- Why it matters: a newer player asked "are you proficient in Insight?" has to infer it from a 7px dot colour; the meaning is carried by colour alone.
- Fix: a one-line legend under the SKILLS title ("gold proficient, blue expertise") or put it in the skill breakdown header; give the dot a shape difference (ring / filled / double) so it survives colour-blindness.
- Command: `clarify`

**[P2] Native light scrollbars on the dark themes at desktop; the tab bar shows one at 1024px**
- What: `color-scheme` is `normal` and no scrollbar styling exists, so at 1024x768 the roster and the `.sheet-tabs` strip (744px of tabs in 624px) show bright white Windows scrollbars on midnight; Notes and Log are off-screen behind it.
- Why it matters: the DM preps on a laptop; a white bar under the gold tab underline is the loudest thing on the sheet and hides two tabs.
- Fix: set `color-scheme: dark` on midnight/candlelit and `light` on vellum (or `scrollbar-color` from tokens), `scrollbar-width: none` on the tab strip with an edge fade, and tighten tab padding so 8 tabs fit 624px.
- Command: `polish`

## Persona Red Flags

**Casey (distracted, one-handed phone)**: tab content begins at y=420; first spell row is off-screen after tapping SPELLS. The dice button (52px, fixed bottom-right) sits over the modifier column of the Skills list, hiding "+4" on whichever row is at y=690-745. Condition pills are 27px tall with 6px gaps. Spell name buttons are 293x20 (the row click saves them).
**Jordan (first-timer)**: no legend for hollow/gold/blue skill dots; "ELI5" is unexplained; "Equip" on a potion; "Reputation milestones -100 to +100" and "The trades of Azeroth · Journeyman" appear on a character in a non-WoW party with no explanation.
**Sam (screen reader / keyboard)**: roster rows and tabs are operable and the menu follows the menu-button pattern; but the read-only HP has no programmatic relation between "42", "/52" and "+4" (three separate text nodes, temp HP distinguished by colour only), and tabs are `role="tab"` without `aria-controls` or arrow-key movement.

## Minor Observations

- The character name is printed twice on a phone: in the top bar ("LYRA MOONWHISPER") and as the 32px h1 directly below.
- Spells with no description (all demo spells; "homebrew, placeholders" per the template comment) render an empty `.spell-expand`, visible as a stray 1px vertical tick under every row.
- Log header: "ACTIVITY LOG" and "recent updates to this character" touch with no gap at 375px.
- Professions empty state floats in roughly 600px of blank panel; the "Crafting in Azeroth" disclosure is pushed to the very bottom.
- Product principle 4 ("a table that has not enabled a variant should never see its vocabulary"): the Professions tab and its Azeroth copy are unconditional in `character-sheet.component.html` (only `followerMode` hides them).
- "Recommended spells: The Player's Handbook recommends these for a new Bard" still shows at level 7.
- Vellum: the vitals card appears to carry a soft drop shadow at its lower-right edge, which the system says cards never have; worth a look.
- Background & Story header wraps to "BACKGROUND & / STORY" with "Spy · Chaotic Good" wrapping beside it at 375px.
- Accessibility bug: `.ability-save` is hidden with `opacity: 0` only on the four non-proficient abilities, so the accessibility tree exposes "save" on all six ability cards (confirmed in the browser's tree). A screen-reader user hears every save as proficient. Use `hidden` / `visibility: hidden` or do not render it (P2, `harden`).

## Questions to Consider

- Does a player on the Spells tab need the portrait, XP bar and Connect button at all?
- What would Inventory look like if "what am I wearing?" were the only question it had to answer at a glance?
