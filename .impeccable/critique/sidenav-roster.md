Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Sidenav + roster (re-score, 2026-12-11)

**Design Health Score: 31/40, Good.** 2026-12-10 scored 29/40; Phase 2 (2026-11-13) scored 25/40. Change since 2026-12-10: +2 (noise). Change since Phase 2: +6. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 0 (2026-12-10: 0). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change.

Earlier headlines for this surface. Phase 2: Drawer: no close / Escape / focus; stale top bar. 2026-12-10: Fixed 320px sidebar at 1024px.

## How it was reviewed

Browser, demo mode.
- Phone drawer at 375x812 as player (16 demo characters) and as game master (two campaigns), in midnight. The player drawer was also looked at in vellum and candlelit with every text node measured.
- Desktop sidebar seen at 1024x768 and 1280x800 in both roles.
- Search tried with a match ("rogue", 2 rows) and without ("zzzz").
- Opened and closed by the menu button, the ✕, the scrim and Escape.

## Design Specificity Verdict

**LLM assessment:** A solid, specific roster: initials in a tinted disc, name in Cinzel, species and class under it, level in a mono chip, and an active row marked three ways. It behaves as a proper dialog on a phone. It is thin on wayfinding once a player has more than a handful of characters: no grouping by campaign, no sign of which table is live, and a search box that is the smallest control in the drawer.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `roster-empty`, `dm-campaigns`): midnight 2 found, 2 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 2 found, 2 allow-listed, 0 reported. No `page-overflow` in any theme.
Nothing is reported after the allow-list.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed.** The search field is 290x36px with 16px text, no clear button and no result count. "No characters match that search." is a `.panel-empty` line with no `role` and no live region around it. "rogue" returns 2 rows.
- **Confirmed.** The list is flat: 16 rows of 306x54px, 891px of content. A row reads initials, name, species and class, level. No campaign.
- **Confirmed.** The drawer is 323x812px with `aria-modal="true"` and the page behind it is `inert`. The close button is 44x44px. The dialog is labelled "Party menu".
- **Confirmed.** Create Character and Join Campaign are 290x44px and the account row 290x52px, pinned from y=638 to y=794. The review gives the footer as 189px with its padding; the second measurement did not measure the footer box itself.
- **Confirmed.** Vellum search field: border `rgb(205,185,140)` on fill `rgb(228,214,178)` is 1.33:1. The fill against the drawer ground `rgb(237,226,196)` is 1.12:1.
- **Confirmed.** The desktop sidebar is 320px at 1024px and at 1280px, leaving 704px and 960px.
- Rows are `div role="button"`.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Active row is clear. No result count on search, no sign of a live session on a row. |
| 2 | Match with the real world | 3 | The game master's campaign drawer is still named "Party menu". |
| 3 | User control and freedom | 3 | Four ways to close. The search field has no clear button. |
| 4 | Consistency and standards | 3 | Search is 36px tall beside 44px buttons and 54px rows. |
| 5 | Error prevention | 4 | Nothing destructive lives here. Looked for a trap and found none. |
| 6 | Recognition rather than recall | 3 | A flat list; the campaign a character belongs to is not shown. |
| 7 | Flexibility and efficiency | 3 | Search covers name, player and class. No grouping, sorting or recents. |
| 8 | Aesthetic and minimalist design | 3 | Phone: the list gets 476 of 812px. Game master desktop rail is mostly empty. |
| 9 | Error recovery | 3 | "No characters match that search." is plain but is not announced and offers no reset. |
| 10 | Help and documentation | 3 | Little is needed. The settings entry is an avatar row with a 15px gear. |
| | **Total** | **31/40** | **Good** |

## What's Working

1. **Dialog behaviour on a phone.** `aside#party-drawer` is 323x812px with `aria-modal="true"`, the page behind is `inert`, focus lands on a 44x44px close button, the scrim is `rgba(0,0,0,0.55)`, Escape closes and focus returns to the menu button.
2. **The active row has three cues:** a celestial fill at 14%, a 2px gold marker and `aria-current`. Rows are 306x54px. Name 13px Cinzel at 15.33:1, meta 12px at 6.65:1, level chip 11px JetBrains Mono at 7.64:1 (midnight).
3. **All three themes pass.** No text under 4.5:1 in the drawer in midnight, vellum or candlelit.

## Priority Issues

**[P2] The search field is the smallest target in the drawer**
- What: 290x36px at 375px wide (16px text). No clear button, no count of results, and the empty line (13px, 6.65:1) is not a live region, so a screen-reader user typing a search hears nothing change.
- Fix: 44px height, a clear button, and a polite status ("2 characters").
- Command: `harden`

**[P2] The list is flat**
- What: 16 rows, 891px of content in a 476px window. Rows do not show which campaign a character is in, and nothing marks a character whose table is in session. A player in two campaigns scans by name.
- Fix: group under campaign headings, or add the campaign name to the meta line, and put a small "Live" mark on rows whose campaign has a session.
- Command: `clarify`

**[P2] The footer takes 189px of a phone screen**
- What: Create Character (290x44px, primary), Join Campaign (290x44px) and the account row (290x52px) are always pinned. Creating a character is rare; choosing one is the job.
- Fix: one row with two half-width buttons, or let the two actions scroll with the list.
- Command: `distill`

**[P3] Vellum search-field edge**
- What: border `rgb(205,185,140)` on fill `rgb(228,214,178)` is 1.33:1. The magnifier and placeholder carry it, but the field has almost no edge.
- Command: `polish`

**[P3] Naming and leftovers**
- What: the game master's drawer lists campaigns under a dialog labelled "Party menu". The account row shows "Adventurer" with an empty second line in demo mode; the only hint that it opens settings is a 15x15px gear and a `title`.
- Command: `clarify`

**[P3] Game master desktop rail**
- What: two 66px campaign rows and one button in a 320x800px rail; the rest is empty.
- Command: `adapt`

## Persona Red Flags

**One-handed phone user:** the drawer opens from a 44x44px button at the top left, the far corner for a right thumb. Rows and footer buttons are comfortable once open.
**First-time player:** "Create Character" is the gold button and cannot be missed. "Join Campaign" sits under it. Good.
**Game master mid-combat:** two taps to change campaign. Nothing in the drawer shows which campaign has the live session.
**Screen-reader or keyboard user:** rows are `div role="button"` with `tabindex`; they work, native buttons would be safer. Search results are silent.

## Minor Observations

- The list fades out with a 20px mask at the bottom, which reads as "more below". Good.
- The level chip is 26x20px, read-only.
- Desktop sidebar is 320px at both 1024 and 1280px, which leaves 704px of content at 1024.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source, except where marked.

- **Fixed: the list ended in an operating-system scrollbar and a sliced row (P2).** `color-scheme` is `dark` on midnight, `scrollbar-color` is set from a token, and the reviewer saw a 20px fade at the list's lower edge.
- **Fixed: the game master's empty state had no button on a phone (part of the P3).** "No Campaign Chosen" now offers "Open Campaigns" (158x44px) and "New Campaign" (171x44px).
- **Partly: the sidebar takes 320px at 1024px and never gives it back (P2).** It is still a fixed 320px. But the two things it broke are fixed: the sheet's tab strip now fits (622px in 622px) and the party board no longer loses a column (580px in 580px).
- **Remains: opening a member's sheet turns the game master's sidebar into a player's (P2).** Checked at 1024x768: tapping a party card swapped "Your campaigns" for the full character roster; "Back to Campaign" is the way back. This review did not raise it.
- **Remains: small dead ends (P3).** Still no clear button in the search field and no reset on the empty line.
- **Not re-checked: roster taps ignored while the session view is open (P2).** Neither pass of this run reproduced or disproved it.
