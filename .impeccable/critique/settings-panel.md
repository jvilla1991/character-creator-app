Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Settings panel (re-score, 2026-12-11)

**Design Health Score: 32/40, Good.** 2026-12-10 scored 31/40; Phase 2 (2026-11-13) scored 23/40. Change since 2026-12-10: +1 (noise). Change since Phase 2: +9. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 0 (2026-12-10: 0). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change.

Earlier headlines for this surface. Phase 2: Unnamed toggles; account fields save nothing. 2026-12-10: Close is 28x28; Sign Out is pinned under the thumb.

## How it was reviewed

Browser, demo mode.
- Phone 375x812 as player and as game master, in midnight, vellum and candlelit (themes set with the panel's own picker). Every control read and measured; View as, a theme swatch and the close button were pressed.
- Sign Out was pressed last: it went straight to `/login` with no question.
- Desktop 1280x800 (midnight): the panel was opened and measured, not walked control by control. It is a 440x800px slide-over from the left, switches still 42x24px, roll-style segments 80x29 and 83x29px, Sign Out 387x35px.

## Design Specificity Verdict

**LLM assessment:** A clean, short slide-over that looks like the rest of the app: three theme swatches that preview their own palette, gold section labels, one pinned Sign Out. It is a little generic in structure (label, sub-label, switch) but the swatches and the "View as" control are this product's own. The problems are small targets and one measured contrast miss in vellum.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `settings`): midnight 1 found, 1 allow-listed, 0 reported; vellum 1 found, 0 allow-listed, 1 reported; candlelit 1 found, 1 allow-listed, 0 reported. No `page-overflow` in any theme.

Reported, after the allow-list:

- `low-contrast` (advisory) on `div.seg-mini > button.active`: 4.3:1 (need 4.5:1), text #714d1c on #d3c29c (vellum). Note: known vellum near-miss, reported on 2026-12-10 and still open. The reviewer found the same pairing without the detector.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed.** Each switch is 42x24px. The row beside it (`.pref-row`, 300x62px) has `cursor: auto` and no handler. "Digital" is 80x29px and "Manual" 83x29px.
- **Confirmed.** Vellum, selected "Digital": `rgb(113,77,28)` on `rgb(211,194,156)`, 4.30:1. In midnight the same label is 7.39:1 and in candlelit 7.47:1.
- **Partly.** "Sign Out" at 4.29:1 is the hover state. At rest in midnight the label is `rgb(214,124,123)` on `rgb(19,25,52)`, 5.78:1. `.btn.danger:hover` adds a 20% crimson fill, which gives `rgb(58,45,66)` and 4.30:1. Hover in candlelit is 4.39:1 (6.15:1 at rest); in vellum 5.14:1 (7.18:1 at rest). So the miss is real for a pointer in the two dark themes, and does not exist on a phone.
- **Not confirmed.** "Focus is lost when the panel closes on a phone." Closing the panel with its close button left `document.activeElement` on the menu button (`.mobile-menu-btn`), not on `body`. The second pass drove the panel by script and did not try Escape or the scrim, so one of those may be what the reviewer saw.
- **Confirmed.** "ELI5 spells" sits in the "View As" group. The four section labels are `span.panel-title`. "View as" is a `role="tablist"` with two `role="tab"` buttons and no panels.
- **Confirmed.** The panel is 353px wide at 375px, the close button 44x44px, the body scrolls 844px in 588px, and Sign Out (300x44px) is pinned at y=746.
- Theme swatches are 93x78px.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Theme and role apply at once behind the panel. Nothing says the choice was saved. |
| 2 | Match with the real world | 3 | "ELI5 spells", "adv/disadv", "Default theme" (there is only one theme setting). |
| 3 | User control and freedom | 4 | Close button 44x44px, Escape, scrim; every setting is a reversible toggle. |
| 4 | Consistency and standards | 3 | "View as" is a `tablist` with no panels; the spell preference sits inside the View as group. |
| 5 | Error prevention | 3 | Sign Out is a full-width button 83px from the last switch; it signs out with no confirmation (demo mode). |
| 6 | Recognition rather than recall | 4 | Every control is visible with a plain sub-line. |
| 7 | Flexibility and efficiency | 3 | Short. The game master gets no settings of their own. |
| 8 | Aesthetic and minimalist design | 3 | Tidy. The body scrolls 844px in a 588px window on a phone to reach three switches. |
| 9 | Error recovery | 3 | No error path seen. "These come from your account and can't be edited here." is honest but offers no route. |
| 10 | Help and documentation | 3 | Sub-lines do the job. |
| | **Total** | **32/40** | **Good** |

## What's Working

1. **Theme swatches** are 93x78px previews with the name under them and `aria-pressed`; the choice applies to the page behind at once and is stored (`tm_theme`).
2. **Switches are real `role="switch"` buttons** with `aria-labelledby` and `aria-describedby` pointing at the label and sub-line.
3. **The slide-over is a labelled modal dialog** ("Profile and settings"), 353px wide on a 375px phone, with a 44x44px close button and a pinned footer.

## Priority Issues

**[P2] Switches and segment buttons are small, and the row does nothing**
- What: each switch is 42x24px; the label beside it is not clickable. "Digital" and "Manual" are 80x29px and 83x29px. 375x812, all themes.
- Why it matters: a player changing "Advantage prompt" between turns has a 24px target.
- Fix: make `.pref-row` the hit area (it is about 63px tall), and raise the roll-style segments to 44px.
- Command: `adapt`

**[P2] Vellum: the selected "Digital" label is 4.3:1**
- What: text `rgb(113,77,28)` on `rgb(211,194,156)`, Cinzel 11px, 375x812, vellum. The floor is 4.5:1.
- Fix: use `gold-deep` at full strength or lighten the pressed fill.
- Command: `polish`

**[P2] "ELI5 spells" is filed under View As**
- What: it appears only for players, directly under the role control, before Account.
- Fix: give it a "Spells" or "Reading" group, and name it for what it does ("Plain-language spells").
- Command: `clarify`

**[P3] Focus is lost when the panel closes on a phone**
- What (reviewer): the panel is opened from the account row inside the drawer; the drawer closes behind it, so on close `document.activeElement` was `body`.
- Second measurement: Not confirmed. With the close button, focus ended on the menu button.
- Fix: return focus to the menu button on every way of closing.
- Command: `harden`

**[P3] Section labels are `span.panel-title`, not headings**
- Command: `harden`

**[P3] "Sign Out" text is 4.29:1**
- What (reviewer): `rgb(214,124,123)` on a tinted `rgb(58,45,67)`, Cinzel 11px, measured at 1280x800 in midnight. The same danger-button pairing measured 4.29:1 on "Discard Character" in the wizard.
- Second measurement: Partly. The tint is the hover fill. At rest the label is 5.78:1.
- Command: `polish`

## Persona Red Flags

**One-handed phone user:** Sign Out is pinned in the thumb zone (y 746 to 790) while the things changed more often are 24px switches.
**First-time player:** "ELI5" and "ask adv/disadv before rolling" assume vocabulary.
**Game master:** no session or campaign defaults here; the role switch is the only game-master control.
**Screen-reader user:** "View as" announces as tabs; a radio group or two `aria-pressed` buttons would match what it does.

## Minor Observations

- Email reads "Not set" in demo mode, followed by a line that says it cannot be edited here.
- In vellum the selected "Dungeon Master" segment turns sage green (celestial mixed into parchment); an impression, it reads as a different accent from midnight's blue.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Partly fixed: Close was the smallest target and Sign Out the easiest (P2).** The close button is now 44x44px (it was 28x28px). Sign Out is still a 300x44px button pinned at y=746, and it still signs out without asking.
- **Fixed: a native white scrollbar on the panel body at desktop (minor).** `color-scheme` and `scrollbar-color` are now set for every theme.
- **Remains: the role switch says too little for what it does (P2).** Still a `tablist` with no sub-line, and "ELI5 spells" is still inside its group.
- **Remains: the Account block is a dead end (P3).** The same two read-only values and the same sentence.
- **Remains: "Default theme" and small segments (P3).** The title is unchanged and the segments are still 29px tall.
- **Remains: the vellum 4.3:1 on the selected roll style.** Reported by the detector on both dates.
