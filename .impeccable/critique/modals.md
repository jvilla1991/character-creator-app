Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Modals (re-score, 2026-12-10)

**Design Health Score: 29/40 — Good.** Phase 2 (2026-11-13) scored 23/40; change: +6. P0 issues: 0 (Phase 2: 0). P1 issues: 1. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Three dialects; disabled buttons look enabled; Escape on 2-3 of ~10.

## How it was reviewed

Browser, demo mode, phone 375x812 midnight unless noted. Opened and measured:
- Stat breakdown ("Armor Class", incl. "Add a line"), dice roller (added d20 + d6, rolled), portrait dialog, delete-character confirm ("Strike from the Record"), Join a Campaign (player role).
- As DM: "Open a New Campaign", DM edit ("Edit Level", "Edit XP", both saved against demo data), level-up ("Ascend a Level", reached by giving a demo character enough XP).
- Desktop 1024x768 vellum: level-up modal. Candlelit not viewed.
- Source only: `modal.component.ts`, `confirm-host.component.ts`, every `ConfirmService` call (titles and labels), `level-up-prompt` ("Level up … Later / Level Up Now"), the join dialog's slot-inventory consent step, Manage Party and Delete Campaign templates.
- Not reached: the player-side level-up prompt, rest-vote dialogs, the session character picker (demo mode does not produce them).

## Design Specificity Verdict

**LLM assessment:** The shell is authored: a double hairline frame, a Cinzel title tinted by tone (celestial for work, crimson for destruction, gold for the dice), no shadow, a blurred backdrop. The stat breakdown is the best piece: a ledger ("Unarmored 10 / Dexterity +2 / Total 12") that is plainly this product's idea. The dice tray with seven coloured die shapes is the one deliberately playful object in the app and it earns it. The form dialogs (create campaign, join) are the generic part: stacked label/input pairs with the title jammed on top.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `portrait-dialog`, `dice-roller`): midnight 20 found, 18 allow-listed, 2 reported; vellum 20 found, 18 allow-listed, 2 reported; candlelit 20 found, 18 allow-listed, 2 reported.

Reported, after the allow-list:

- `nested-cards` on `div.rc`: Card inside card (all themes). Note: the class resource counter inside its panel; one element, repeated on every screen that shows the sheet behind a dialog.

**Checked by measurement (parent, after the review was read):**

- **Confirmed in source.** `canConfirm` in the level-up dialog checks the subclass, milestone, fighting-style cantrips, feat choices and subclass choices, but not the spell picks. "Level Up" being live at "SPELLS 0/2" is what the code says, so whether spell picks may be skipped is an owner decision, not a bug report.
- **Confirmed in source.** The dialog itself scrolls (`max-height: 88vh; overflow-y: auto`). The 220px inner spell list was not re-measured.
- The detector scans the portrait and dice dialogs only; both report nothing of their own. Level-up, DM edit and the rest are outside the scan's click paths.
- Phase 2 headline is fixed: one shared dialog shell, Escape and focus return on every dialog the reviewer opened, and dashed disabled buttons.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Titles name the dialog, Save turns from dashed to solid on change, the dice total is 38px; but the roll result has no live region and "Edit Level" saves with no confirmation beyond the number changing behind the closing dialog. |
| 2 | Match with the real world | 3 | "Unarmored 10, Dexterity +2" reads like the rulebook; "(d8 avg +2 CON) → max 59" is terse but right; "Answer the Call" is a join button that does not say join. |
| 3 | User control and freedom | 3 | Every dialog has ✕, Escape, Cancel and returns focus to its trigger; a backdrop tap also closes level-up and create-campaign and throws away what was picked. |
| 4 | Consistency and standards | 3 | One shell, but three action-row layouts (Cancel + stretched primary; right-aligned fixed pair with inline `flex: none`; centred pair on delete), a 36px ✕ on the shell against a 30px boxed "×" on the dice roller, and two voices for confirm buttons ("Reconsider / Erase Forever" against "Cancel / Delete Shop"). |
| 5 | Error prevention | 3 | Cancel is first in the DOM and takes focus on destructive dialogs; Save is disabled until something changed; but "Level Up" is live with "SPELLS 0/2". |
| 6 | Recognition rather than recall | 3 | "Now 7. Enter the new total.", a pre-written log entry, portrait previews "On the sheet / In the roster"; start-date fields in create-campaign are labelled only by placeholders ("Month · Hamme" cut at 136px). |
| 7 | Flexibility and efficiency | 2 | Dice roller has no modifier, no advantage, no "roll again" (Roll goes dashed after a result while the dice stay in the field); level-up lists 96 spells from level 1 up with a search box but no level filter. |
| 8 | Aesthetic and minimalist design | 3 | Breakdown, DM edit, delete and join are tight; create-campaign asks for hue, three variant rules, a week system and a four-part start date before a name-only campaign can exist. |
| 9 | Error recovery | 3 | "Each line needs a label that says where it comes from." appears under the offending row; the join error is inline crimson text; other failures could not be produced. |
| 10 | Help and documentation | 3 | One instruction line on the dice roller, "?" context help beside each campaign option (28px with a halo), file limits under "Choose image". |
| | **Total** | **29/40** | **Good** |

## Cognitive Load

Failed checklist items: 1 of 8 (low): **Minimal choices** in level-up (96 spells) and create-campaign (5 hues + 3 rule toggles + 6 week systems + 4 date fields in one pass).
Decision points over 4 options: banner hue (5), week definition (6), dice (7, fine: they are distinct shapes), level-up spell list (96), join character select (17).

## What's Working

1. **The stat breakdown.** 345px wide, rows of label / mono value / a 92x44 "Remove", "Add a line" inserting an amount (50px) and label field with focus placed in the label, and the Total updating live (12 to 13). It answers "why is my AC 15?" in two seconds.
2. **Safe destruction.** "Strike from the Record" names the character, species, class and level, opens with focus on the non-destructive button, uses the crimson tone and `role="alertdialog"`.
3. **Mechanics are right everywhere.** `aria-modal`, `aria-labelledby` on a real h2, focus moved in, Tab trapped, Escape closes, focus returned to the opener (checked on Join Campaign), 44px action buttons on every dialog.

## Priority Issues

**[P1] Level-up: a 220px window onto 5,940px of spells, inside a modal that also scrolls**
- What: "Ascend a Level" is 713px tall with 985px of content. Its `.spell-list` is a second scroll box, 220px tall, holding 96 rows of 56px with native 18px checkboxes, sorted from level 1 for a character who just gained level 4 and 5 slots. The actions ("Not Yet" 92x44, "Level Up" 179x44) sit below the fold at y=966. "Level Up" is enabled at "SPELLS 0/2". On desktop the two scrollbars sit side by side.
- Why it matters: this is the one dialog every player meets, usually on a phone mid-session with the table waiting. Two nested scrollers under one thumb, and an easy way to finish without the spells.
- Fix: make level-up full-height on phones with a pinned action bar; let the spell list flow in the dialog's own scroll; add level chips (default to the newest slot level) and reuse the wizard's row; keep "Level Up" dashed until picks are made or add an explicit "Choose later".
- Command: `layout`

**[P2] Action rows scroll out of reach on tall dialogs**
- What: in "Open a New Campaign" Cancel / Create are at y=795 while the dialog ends at y=764; same in level-up. `.modal-actions` is ordinary flow content.
- Why it matters: the primary action is invisible on first open; a DM cannot tell whether the form is finished.
- Fix: `position: sticky; bottom: 0` with the surface colour and a top hairline for `.modal-actions`.
- Command: `adapt`

**[P2] The dice roller forgets the two things said at every table: "plus what?" and "again"**
- What: no modifier field, no advantage/disadvantage; after a roll, Roll is disabled though d20 and d6 are still in the tray; focus drops to `<body>` when Roll disables; the result panel is not a live region; ✕ is 30x30.
- Why it matters: most rolls in play are d20 plus a number. The tool forces mental arithmetic and a rebuild for each roll.
- Fix: a "+ / -" modifier stepper in the result row, "Roll again" replacing the disabled Roll, `role="status"` on the total, keep focus on the roll button, 44px ✕.
- Command: `harden`

**[P2] Titles sit on top of the first label**
- What: `.modal-title` has 4px below it. "JOIN A CAMPAIGN" / "INVITE CODE", "EDIT LEVEL" / "NEW LEVEL", "OPEN A NEW CAMPAIGN" (wraps to two lines at 375) / "CAMPAIGN NAME *" read as one stack of uppercase Cinzel.
- Why it matters: the title stops working as a title; the first label looks like a subtitle.
- Fix: 16px between `.modal-head` and the first field, or a hairline; shorten to "New Campaign" so it fits one line.
- Command: `typeset`

**[P3] Create-campaign front-loads every option**
- What: hue (five 89x35 buttons), three Darker Dungeons toggles with 14x13 checkboxes, week system, four date inputs with placeholder-only labels; the name placeholder "The Ashfall Accord" is styled close to entered text.
- Why it matters: a first-time DM must read variant rules before a campaign exists.
- Fix: name + setting first; "Table rules" and "Calendar" as collapsed sections; visible labels for day / month / year / weekday.
- Command: `distill`

## Persona Red Flags

**Casey (phone)**: nested scroller in level-up; Create off-screen in create-campaign; 25px "Average / Roll" buttons; 30px dice ✕; 14px checkboxes (labels are tappable, which saves them).
**Sam (screen reader / keyboard)**: dice total not announced and focus lost after Roll; die buttons are named "d6 1" after adding, with no word for the count; the rest is solid.
**Alex (DM, power user)**: "Edit Level" 7 to 8 saves instantly with no summary of what did and did not change (max HP stayed 52 while hit dice became 8/8); no modifier or history in the dice roller; the pre-written log entry "DM changed level 7 → 8" is a real time-saver.

## Minor Observations

- Tone use: almost everything is celestial; gold is only the dice roller. The tone carries little meaning beyond "crimson = destructive".
- "Answer the Call" and "Erase Forever" are flavour on buttons, while every `ConfirmService` dialog uses plain verbs; pick one rule.
- Join's character select lists all 17 characters although the dialog was opened from one sheet (it is preselected).
- Vellum holds up on the level-up modal; the "+3 → +4" and slot change cells use a celestial outline to mark what changed, which is a good detail.
- Portrait dialog: the zoom slider is disabled (177x16) before an image is chosen but looks like a live control.

## Questions to Consider

- May a player finish a level-up without choosing the new spells?
- What is the most common roll at the table, and how many taps does it cost here?
