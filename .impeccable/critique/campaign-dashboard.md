Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Campaign dashboard (re-score, 2026-12-10)

**Design Health Score: 28/40 — Good (bottom of band).** Phase 2 (2026-11-13) scored 21/40; change: +7. P0 issues: 0 (Phase 2: 0). P1 issues: 2. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Curated cards vanish in vellum; one-tap deletes.

## How it was reviewed

Browser, demo mode, DM role, "The Veiled Compass".
- Phone 375x812 midnight (full scroll: header, KPI strip, party board, treasury, curated shops / encounters / loot, session notes, campaign week) and vellum (top of page).
- Desktop 1024x768 midnight (top) and candlelit (party board to curated loot).
- Tried to open the curated encounter "Goblin Ambush (demo)": demo data returned the toast "Could not open that encounter. Try again.", so the encounter / shop / loot editors were read from source (`curated-encounters.component.html`) only.
- Source read: `campaign-dashboard.component.html`.

## Design Specificity Verdict

**LLM assessment:** The top half is authored: "CAMPAIGN · SESSION 14 · 2 HEROES", the campaign name in Cinzel, "Waterdeep & the Sword Coast ✦ The Lantern's Debt", the invite code as a mono chip with its own "?", and a party board that turns into HP-bar cards on a phone. The lower half is three near-identical "name field + Create" cards that could be any CRUD admin, and the four-number strip under the header is the stock KPI row with a fantasy caption.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `dm-campaigns`, `campaign-dashboard`): midnight 8 found, 6 allow-listed, 2 reported; vellum 9 found, 6 allow-listed, 3 reported; candlelit 8 found, 6 allow-listed, 2 reported.

Reported, after the allow-list:

- `tiny-text` on `span.note-time`: 11px body text (all themes). Note: 11px is the floor, not below it.
- `low-contrast` (advisory) on `span.eyebrow`: 4.4:1 (need 4.5:1) — text #605338 on #c7c99e (vellum). Note: known vellum near-miss, still open.

**Checked by measurement (parent, after the review was read):**

- **Confirmed, and raised to P1 by the parent.** In Curated Shops the "Import JSON" button spans x=334 to 419 at 375px; its row (`.new-shop`) does not wrap. `main` measures 419px in a 367px box, so the dashboard pans sideways. This is the same class of failure as the session shop control: clipped, not cramped.
- **Confirmed.** At 1024x768 the party board (`.board`) holds 734px of columns in a 582px box, the sidebar takes 320px, and `color-scheme` is `normal`, so the scrollbar is the operating system's.
- The Curated Shops block is deferred until it scrolls into view. The detector has no overflow rule, so it cannot catch either pan.
- Phase 2 headline: deletes now confirm (harden slice), and the detector reports no contrast failure on the dashboard in vellum beyond the known 4.4:1 invite eyebrow.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Session number, "1 active now" in crimson, "2 entries", toasts on failure; "Refresh party" is a manual button, and nothing on the page shows when the party data was last read. |
| 2 | Match with the real world | 3 | "at the table", "set your DCs", "released, not deleted" in the delete dialog; "TOP PASS. PERC" / "PASS. INS" are abbreviations a DM knows but are never spelled out. |
| 3 | User control and freedom | 3 | Delete Campaign is an alertdialog with Cancel and a precise consequence; "‹ All encounters" back link; notes have edit and delete. |
| 4 | Consistency and standards | 2 | Two card dialects on one page: gold-caps "PARTY VITALS BOARD" / "SESSION NOTES" panels versus "DM · SHOPS / Curated Shops" eyebrow-plus-serif cards; only Loot has an empty-state line, Shops shows nothing; only Shops has "Import JSON". |
| 5 | Error prevention | 3 | Create stays dashed until a name is typed; delete is disabled while a session is live, but the reason is in `title` only and the 44px trash button sits 8px from "Manage Party". |
| 6 | Recognition rather than recall | 3 | Everything is on the page; the three name fields are labelled only by placeholders that truncate at 375px ("New shop name (e.g. Barth", "New loot list name (e.g. Go"). |
| 7 | Flexibility and efficiency | 2 | Enter creates; JSON import exists for shops only; no duplicate / reorder for encounters or loot lists; party refresh is manual. |
| 8 | Aesthetic and minimalist design | 3 | Calm overall; the KPI strip spends a full row on "HEROES 2 at the table" (already in the eyebrow) and "AVG LEVEL 7.0 party tier". |
| 9 | Error recovery | 3 | "Could not open that encounter. Try again." and an inline "Could not load the encounters. Try again" link name the failure and offer the retry; neither says why. |
| 10 | Help and documentation | 3 | "?" on Invite code and Clock; empty states that give the next step ("Create one, fill it with spoils, then drop it from Session Mode."). |
| | **Total** | **28/40** | **Good (bottom of band)** |

## Cognitive Load

Failed checklist items: 1 of 8 (low).
- **Grouping**: the three curated cards plus notes and week editor are one undifferentiated scroll; "prepare" tools and "table status" are not separated.
No decision point exceeds 4 options (header: Start Session, Manage Party, delete, "?").

## What's Working

1. **Start Session is unmistakable on a phone.** A full-width emerald button directly under the invite code, above everything else.
2. **The party board adapts instead of shrinking.** At 375px each hero is a card: name, class/level, "42/52 +4 81%" with the bar, then AC / Pass. Perc / Pass. Ins tiles and a condition chip ("RAGING", "STEADY"); the whole card opens the sheet.
3. **The destructive path is written carefully.** "its sessions, encounters, shops and notes go with it. Its characters are released, not deleted ... This cannot be undone."

## Priority Issues

**[P1] At 1024px the party board hides its Conditions column behind a native scrollbar**
- What: `.board` is 734px of columns in a 582px box; "CONDITIONS" is off-screen and a bright white Windows scrollbar sits under the last hero in both midnight and candlelit.
- Why it matters: conditions are the one column a DM scans mid-session ("who is still poisoned?"), and a laptop at 1024-1280px is the likeliest DM device.
- Fix: drop the fixed column widths (let the name column shrink, merge the two passive columns into one "PP / PI" cell) or switch to the card layout below about 1100px of board width; theme the scrollbar.
- Command: `adapt`

**[P2] "Import JSON" is clipped off the phone screen and makes the page pan**
- What: in Curated Shops the row is field + "Create" + "Import JSON"; at 375px the third button spans x=334-419, only "IM / JS" is visible past the card edge, and `main` becomes 419px wide in 367px.
- Why it matters: clipped, not merely cramped; the whole dashboard slides sideways under a thumb.
- Fix: wrap the row (`flex-wrap: wrap`) so Import JSON drops under the field, or move it to a text link under the card title.
- Command: `adapt`

**[P2] The curated cards invert field and button proportions and label by placeholder**
- What: at 1024px the name input is about 215px with a truncated placeholder ("New shop name (e.g. Barthen") while the disabled dashed "Create" is about 220px; at 375px the placeholder truncates harder. There is no visible label.
- Why it matters: the DM is typing a name they will pick from a dropdown later in a session; the field should be the wide thing and the example should be readable.
- Fix: `flex: 1` on the input and an intrinsic-width button; a short visible label ("New shop") with the example as a hint line.
- Command: `layout`

**[P2] The KPI strip is filler**
- What: HEROES 2 / AVG LEVEL 7.0 / TOP PASS. PERC 14 / CONDITIONS 1, each with a caption, in 30px numerals (a 2x2 block 226px tall on a phone).
- Why it matters: two of four numbers repeat what is already on screen; on a phone the strip pushes the party board a full third of a screen down.
- Fix: keep the two that inform a decision (top passive Perception, active conditions) as chips in the header row beside the invite code; drop the strip.
- Command: `distill`

**[P3] Two section-header dialects**
- What: panels use a gold 13px caps title with a rule; curated cards use an 11px "DM · SHOPS" eyebrow over a 20px Newsreader bold title with no rule.
- Why it matters: the page reads as two products stacked.
- Fix: one header pattern; if "DM ·" is meant to mark authoring tools, make it a chip on the standard panel title.
- Command: `polish`

## Persona Red Flags

**Casey (DM glancing at a phone)**: "Import JSON" off-screen; the dice button (52px, bottom-right) covers the right end of whatever row is at y=745-800 (observed over "359 GP" and over the board's "81%"); note Edit / Delete are 32x32.
**Alex (prepping ten encounters)**: one encounter at a time, no duplicate, no JSON import for encounters or loot although shops have it; creature rows have AC / HP / Qty only as placeholders.
**Riley (edge cases)**: delete-campaign is disabled during a live session with the reason only in a tooltip (a disabled button shows none); Shops has no empty state while Loot does; opening the demo encounter fails with a generic retry message.

## Minor Observations

- "↻ Refresh party" is pulled up with `margin-bottom: -8px` so it reads as a tab glued to the board's top edge.
- At 1024px the campaign name wraps to "THE VEILED / COMPASS" and the eyebrow to two lines while about 200px of row is free beside the invite chip.
- The deferred placeholders ("Loading curated shops…") are styled inline (`font-size: 13px`) rather than with tokens.
- Vellum: the KPI card shows a soft shadow along its bottom and right edges; the system says cards never float.
- Campaign Week sits last with the sub-line "Free-text weekdays — repetition counts weeks", which needs a second read.

## Questions to Consider

- Which two numbers on this page does a DM actually act on mid-session?
- Should prepare-ahead tools and at-the-table status share one scroll?
