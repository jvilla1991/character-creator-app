Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Sidenav + roster (re-score, 2026-12-10)

**Design Health Score: 29/40 — Good.** Phase 2 (2026-11-13) scored 25/40; change: +4. P0 issues: 0 (Phase 2: 0). P1 issues: 0. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Drawer: no close / Escape / focus; stale top bar.

## How it was reviewed

Browser, demo mode.
- Phone 375x812 midnight: drawer opened from the top bar as player (17 characters after the wizard test) and as DM ("Your campaigns"); search with a match ("rogue") and with no match; both empty states of the main area ("No character selected", "No campaign chosen").
- Phone vellum: drawer, with computed colours checked after the theme transition.
- Desktop 1024x768 midnight and vellum: fixed sidebar.
- Candlelit not viewed.
- Source: `main-content.component.html`, `sidenav.component.html` lines 150-217 (drawer, `inert` main, top bar, return bar).

## Design Specificity Verdict

**LLM assessment:** Quietly on-brand. Cinzel small-caps names over a 12px species/class line, a mono "L7" chip, round initial tokens and a gold primary at the bottom make it read as a party ledger, not an inbox. Nothing in it is memorable, and for a navigation list that is the right call. The parts that look unfinished are the operating-system scrollbar and the hard cut at the bottom of the list.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `roster-empty`, `dm-campaigns`): midnight 1 found, 1 allow-listed, 0 reported; vellum 0 found, 0 allow-listed, 0 reported; candlelit 1 found, 1 allow-listed, 0 reported.
Nothing is reported after the allow-list.

**Checked by measurement (parent, after the review was read):**

- **Confirmed.** The sidebar is a fixed 320px at 1024px, and `color-scheme` is `normal` (native scrollbars on the dark themes).
- Not re-measured by the parent: roster taps while the session view is open, and the sidebar swapping to the character roster when a DM opens a member's sheet.
- Phase 2 headline is fixed: the reviewer found a 44x44 close button, Escape, tap-outside and an `inert` main on the drawer.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Active row has a gold left marker and `aria-current`; the phone top bar repeats the open character's name. With the DM's session view open, tapping another roster row moves the highlight but the content does not change. |
| 2 | Match with the real world | 3 | "Half-Elf Bard", "L7", "2 heroes · Lv 7" are table shorthand; the hamburger is named "Open party menu" although for a player it opens their own characters, not a party. |
| 3 | User control and freedom | 3 | 44x44 close, Escape, tap outside; main content is `inert` while open. Escape inside the settings panel closes the panel and the drawer together. The search box has no clear button. |
| 4 | Consistency and standards | 3 | Player and DM lists share one row pattern. When a DM opens a member's sheet the whole sidebar swaps from "Your campaigns" to the character roster with "Create Character / Join Campaign". |
| 5 | Error prevention | 3 | Nothing destructive lives here; selecting is reversible. |
| 6 | Recognition rather than recall | 3 | Name, species, class and level on every row; nothing says which campaign a character belongs to, so two campaigns' heroes are told apart from memory. |
| 7 | Flexibility and efficiency | 3 | Search matches name, player and class as you type; no grouping or ordering by campaign, and no keyboard shortcut to focus search. |
| 8 | Aesthetic and minimalist design | 3 | Calm and dense; at 1024px it is a fixed 320px (31% of the width), and the list ends in a hard clip through the ninth row. |
| 9 | Error recovery | 3 | "No characters match that search." is plain but offers no way out except deleting the text. |
| 10 | Help and documentation | 2 | The DM's "No campaign chosen" state has no button on a phone where the list is hidden behind the hamburger; "Join Campaign" gives no hint that an invite code is needed until the dialog opens. |
| | **Total** | **29/40** | **Good** |

## Cognitive Load

Failed checklist items: 0 of 8 (low). One decision point over 4 options: the roster itself (17 rows in demo; realistic accounts hold fewer), mitigated by search.

## What's Working

1. **Phone ergonomics.** Drawer 322px wide, rows 306x54, close 44x44, "Create Character" and "Join Campaign" 290x44 pinned at the bottom in the thumb zone, 16px search text (no iOS zoom).
2. **Search that understands the table.** Typing "rogue" returns "Pip Underfoot" and "Vex Saltbrand" by class; the field's label says so ("Search characters, players, classes…").
3. **Themes hold.** In vellum the level chip (rgb 113,77,28 on a 14% tint), sub-line and placeholder all keep dark-on-parchment contrast.

## Priority Issues

**[P2] At 1024px the sidebar takes 320px and never gives it back**
- What: fixed 320px column at 1024x768, leaving 704px. In that space the sheet tab strip overflows (a native horizontal scrollbar under "Sheet / Spells / Inventory …") and the DM party board loses its last column.
- Why it matters: a DM on a small laptop or a tablet in landscape pays a third of the screen for a list they use once per session.
- Fix: collapse to the drawer below about 1100px, or add a 64px rail state (tokens only) with a toggle.
- Command: `adapt`

**[P2] The list ends in an operating-system scrollbar and a sliced row**
- What: the roster scroller is 458px showing 946px; `color-scheme` is `normal`, so on midnight at desktop it draws a white 17px Windows scrollbar. The ninth row is cut mid-token, and its "L10" chip is clipped at the list edge.
- Why it matters: the brightest object in a dark sidebar is a scrollbar; the cut row looks like a rendering fault.
- Fix: `color-scheme: dark` per theme plus `scrollbar-width: thin` and themed colours; a 16px fade or a hairline at the list's lower edge.
- Command: `polish`

**[P2] Roster taps are silently ignored while the session view is open**
- What: as DM with the session screen up, tapping a character moves the active highlight, the session stays on screen.
- Why it matters: the DM thinks they opened another hero's sheet to check a spell; nothing happened and the sidebar now lies about what is shown.
- Fix: either open the sheet over the session with the existing "Back to Session" bar, or disable the rows with a line of text ("Close the session view to open a sheet").
- Command: `harden`

**[P2] Opening a member's sheet turns the DM's sidebar into a player's**
- What: "Your campaigns" (2 rows, "New Campaign") is replaced by the full character roster and "Create Character / Join Campaign"; the only way back is the "Back to Campaign" button at the top of the sheet. (Seen in demo, where the demo account owns all 17 characters.)
- Why it matters: a DM mid-prep loses their place and is offered player actions that make no sense for the job at hand.
- Fix: keep the campaign list and show the open member as a child row under the campaign ("The Veiled Compass › Lyra Moonwhisper").
- Command: `clarify`

**[P3] Small dead ends**
- What: no clear (✕) in the search field; "No characters match that search." has no reset; the DM's empty state on phone has no button to open the campaign list; initial-token colours (green, tan, blue, purple) carry no stated meaning.
- Fix: clear button inside the field; "Open campaigns" button on the DM empty state; tie token colour to class or drop to one tone.
- Command: `polish`

## Persona Red Flags

**Alex (DM, power user)**: no keyboard path to search; no grouping by campaign; sidebar swaps role when a sheet is opened.
**Casey (phone)**: all targets pass 44px; the only friction is two taps (hamburger, row) for every switch and the lack of a clear button on search.
**Jordan (first-timer)**: "Join Campaign" sits under "Create Character" with equal width; nothing says you need a character first and a code from your DM.

## Minor Observations

- Player empty state reads "No character selected"; the product voice elsewhere says "hero".
- The account row (290x52) is the only way into settings; the gear icon at its right is decoration, not a separate target, which is fine but looks like one.
- The drawer slides in 0.25s; no reduced-motion problem was seen.

## Questions to Consider

- Does a DM on a 1024px laptop need the campaign list open at all once a campaign is chosen?
