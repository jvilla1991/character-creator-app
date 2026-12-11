Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Campaign dashboard (re-score, 2026-12-11)

**Design Health Score: 27/40, Acceptable (top of band).** 2026-12-10 scored 28/40; Phase 2 (2026-11-13) scored 21/40. Change since 2026-12-10: -1 (noise). Change since Phase 2: +6. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 1 (2026-12-10: 2). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. The score fell by 1 and crossed a band line (Good to Acceptable) although both 2026-12-10 P1 issues are fixed. That is noise, not a regression: no change shipped here is known to have made the page worse.

Earlier headlines for this surface. Phase 2: Curated cards vanish in vellum; one-tap deletes. 2026-12-10: "Import JSON" makes the page pan; board clipped at 1024px.

## How it was reviewed

Browser, demo mode, game master role, campaign "The Veiled Compass".
- Phone 375x812 in midnight (whole page scrolled, 2748px). Desktop 1024x768 and 1280x800 in midnight.
- Vellum and candlelit at 375px were checked on the shared components (panels, buttons, toggles) through the settings pass, not by a full walk of this page.
- Opened: Manage Party, the Delete Campaign confirmation (cancelled). The invite-code help button was measured, not opened.
- Tried to open the demo encounter "Goblin Ambush (demo)": demo mode answered with a failure toast, so the encounter editor, the shop editor and the loot-list editor were not seen.

## Design Specificity Verdict

**LLM assessment:** The top half is specific to the job: invite code, Start Session, a party board with passive Perception and Insight, a treasury. The lower half reads as a second design: the three "Curated" cards use a different container, a different title style and an eyebrow the other panels do not have. On a phone the page is a long stack of preparation forms, which is acceptable for a preparation screen, but the stat tiles at the top spend the first screen on numbers a game master rarely needs.

**Deterministic scan** (impeccable 4.8.0, production build, 375x812, screens: `dm-campaigns`, `campaign-dashboard`): midnight 10 found, 7 allow-listed, 3 reported; vellum 9 found, 6 allow-listed, 3 reported; candlelit 9 found, 7 allow-listed, 2 reported. No `page-overflow` in any theme.

Reported, after the allow-list:

- `tiny-text` on `span.note-time`: 11px body text (`campaign-dashboard`, all themes, once per note, so twice). Note: 11px is the floor, not below it. Known.
- `low-contrast` (advisory) on `div.invite-chip > span.eyebrow`: 4.4:1 (need 4.5:1), text #605338 on #c7c99e (`campaign-dashboard`, vellum). Note: known vellum near-miss, still open.
- `low-contrast` on `button.btn.play`: pixel contrast 3.9:1, median 3.9:1 (need 4.5:1) on gradient background, unread layer "Start Session" (`campaign-dashboard`, midnight). Note: **new in this run.** It is the same kind of pixel reading on a gradient ground that was reported for "End Session" on 2026-12-10 and is not reported today. See the measurement below.

**Checked by measurement (second sub-agent, after the review was read):**

- **Confirmed.** P1, the header at 1024x768. The `h1` is 227px wide at x=356, 36px Cinzel, on two lines. The eyebrow is on two lines. The invite chip's label is on two lines (`white-space: normal`). The header's grid computes to `227px 375px` inside 622px. Start Session is 160x36px, Manage Party 165x36px, Delete campaign 34x34px.
- **Not confirmed as a contrast failure.** The detector's new "Start Session" reading. The label's computed colour is `rgb(111,168,114)` and the button has no fill of its own; over the page ground `rgb(8,11,24)` that is 7.02:1. The header ground is a gradient, so this is a solid-ground approximation, and the detector's own pixel readings on gradients have moved between runs before (plan section 11).
- **Confirmed.** Two panel languages. Party Vitals Board, Party Treasury, Session Notes and Campaign Week are `.panel` with a `span.panel-title`. Curated Shops, Encounters and Loot are `section.curated-card` with a "DM · Shops" style eyebrow and a Newsreader `h2`.
- **Confirmed.** At 375px each create field is 209px wide with 187px for text. The placeholders need 283px, 290px and 314px.
- **Confirmed.** Manage Party is 345x630px; `.manage-list` scrolls 911px in 406px; 16 rows of 57px; toggles are 42x24px `aria-pressed` buttons named "Toggle Lyra Moonwhisper"; no search field.
- **Confirmed.** Edit note and Delete note are 32x32px. The invite help is 28x28px.
- **Confirmed.** The page is 2748px tall at 375x812. The party board starts at y=617.
- No sideways overflow at 375px (`main` 375 of 375) or at 1024px (694 of 694).

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Party vitals, conditions count and "2 entries" are live. "Refresh Party" explains itself only in a `title` tooltip. |
| 2 | Match with the real world | 3 | "Free-text weekdays — repetition counts weeks" is not a sentence a game master can act on. |
| 3 | User control and freedom | 3 | Notes have edit and delete; dialogs cancel cleanly. A demo encounter cannot be opened at all (demo limit). |
| 4 | Consistency and standards | 2 | Two panel systems on one page; a text "✕" deletes a note while "✕" elsewhere closes; toggles here are `aria-pressed` buttons, in Settings `role="switch"`. |
| 5 | Error prevention | 3 | Delete Campaign has a strong confirmation. The delete icon sits 8px from Manage Party. Party toggles act at once with no summary. |
| 6 | Recognition rather than recall | 3 | Invite code is visible but cannot be copied with a tap. Placeholders that carry the example are cut mid-word. |
| 7 | Flexibility and efficiency | 2 | 16 heroes in Manage Party with no search or filter; no copy on the invite code; no jump between the seven sections. |
| 8 | Aesthetic and minimalist design | 3 | Four stat tiles take 225px of the first phone screen. Curated cards look like another product's cards. |
| 9 | Error recovery | 2 | "Could not open that encounter. Try again." names the failure but trying again fails the same way and there is no retry button. |
| 10 | Help and documentation | 3 | "?" on the invite code; empty lines say what to do next and where it is used ("then open it from Session Mode"). |
| | **Total** | **27/40** | **Acceptable (top of band)** |

## What's Working

1. **The Delete Campaign confirmation.** `role="alertdialog"`, crimson border and title, focus on Cancel, 44px buttons, and copy that names the campaign and says what survives: "Its characters are released, not deleted".
2. **The party card.** Name, class and level, an HP bar with "42/52 +4" and "81%", then AC, passive Perception and passive Insight in three equal cells and one status chip. The whole 301x199px card is one button to the sheet. This is the glance a game master wants.
3. **Empty lines that point forward:** "No shops yet. Create one or import JSON, stock it with items, then open it from Session Mode."

## Priority Issues

**[P1] The header collapses at 1024x768**
- What: the `h1` is squeezed to 227px wide (x=356, 36px Cinzel) and wraps to "THE VEILED / COMPASS"; the eyebrow wraps to "CAMPAIGN · SESSION 14 · 2 / HEROES"; the setting line wraps; the invite chip label breaks into "INVITE / CODE". Start Session, Manage Party and Delete sit to the right at 36px and 34px tall. The main column is 704px wide, so there is room.
- Why it matters: a laptop at the head of the table is the game master's likely device, and this is the first thing on it.
- Fix: stack the header (title block above the action row) below about 1200px, and never let the chip label wrap (`white-space: nowrap`).
- Command: `adapt`

**[P2] Two panel languages on one page**
- What: Party Vitals Board, Party Treasury, Session Notes and Campaign Week are `.panel` (background `oklch(0.22 0.05 272 / 0.75)`, Cinzel 12px gold title in a `span`). Curated Shops, Encounters and Loot are `section.curated-card` (background cream at 4%, a "DM · SHOPS" eyebrow, a Newsreader `h2`).
- Why it matters: the game master reads them as a different kind of thing, and only the curated ones are headings for a screen reader.
- Fix: one panel shell; keep the `h2` semantics and apply them to every panel title.
- Command: `polish`

**[P2] The create fields cut their own example**
- What: at 375px each input is 209px wide with 187px for text. The placeholders need 283px ("New shop name (e.g. Barthen's Provisions)"), 290px and 314px, so they end at "(e.g. Barthe", "(e.g. G" and "(e.g. Gob".
- Fix: shorten to "Shop name" and put the example in a hint line, or stack the Create button under the field on a phone.
- Command: `clarify`

**[P2] Manage Party is a 16-row list in a second scroll box**
- What: the dialog is 345x630px; inside it `.manage-list` scrolls 911px in a 406px window. Toggles are 42x24px; the row is not clickable. No search, no "seated first" label, no player name.
- Why it matters: the design system says a dialog has one scroll, and a game master seating a new player has to find one hero among sixteen by reading.
- Fix: let the dialog scroll as one, make the row the toggle (57px tall already), add the roster's search field.
- Command: `layout`

**[P2] Small targets**
- What: Edit note and Delete note are 32x32px side by side; the invite help is 28x28px; at desktop the delete-campaign button is 34x34px.
- Command: `adapt`

**[P3] The invite code is text, not a control**
- What: `div.invite-chip` holds two spans. A game master reading "VEIL23" aloud is fine at a table; a tap-to-copy would serve the group chat before the session.
- Command: `delight`

**[P3] Stat tiles**
- What: "Avg Level 7.0 / party tier" and "Heroes 2 / at the table" repeat the eyebrow ("2 HEROES") and the cards below. An impression: the four-tile strip is the generic dashboard move on an otherwise specific page. Only "Top Pass. Perc 14 / set your DCs" earns its tile.
- Command: `distill`

## Persona Red Flags

**Game master mid-combat:** this is the preparation screen, so little applies. The one live need, "who is hurt", is answered by the party board on the second phone screen (it starts at y=600).
**First-time game master:** "Curated" is the product's word for prepared content and is never explained; "Import JSON" appears before any shop exists.
**Screen-reader or keyboard user:** Manage Party toggles are named "Toggle Lyra Moonwhisper" with `aria-pressed`, which works. After Cancel on the delete dialog, focus returns to the Delete campaign button, good.
**One-handed phone user:** Start Session is a full-width 343x44px button at y=216, reachable. The dice button (52x52px, x 309 to 361) sat over the right end of a Create button (x 254 to 338) at one scroll position.

## Minor Observations

- "↻ Refresh Party" hangs above the board as a 155x44px tab; its reason ("new joins also load automatically…") is in a `title` only.
- Campaign Week's sub-line "Free-text weekdays — repetition counts weeks" needs a rewrite.
- At 1280px every panel is one 878px column; Party Treasury spends a full-width panel on two rows.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: the party board hid its Conditions column behind a native scrollbar at 1024px (P1).** `.board` is 580px of content in 580px at 1024x768 and the condition chips sit at x=659, on screen. `color-scheme` is `dark`.
- **Fixed: "Import JSON" clipped off the phone screen and made the page pan (raised to P1).** The button is on its own row at x=37, 125x44px; `main` is 375px in 375px; `page-overflow` reports nothing in three themes.
- **Fixed: Shops had no empty line.** It now reads "No shops yet. Create one or import JSON, stock it with items, then open it from Session Mode."
- **Remains: the curated cards label by a placeholder that is cut (P2).** Still 209px fields with 283 to 314px of placeholder at 375px. The 1024px proportions were not re-measured.
- **Remains: the stat strip is filler (P2, now P3)** and **two section-header dialects (P3, now P2).** Nothing here changed.
- **Remains, and is now the P1:** the campaign name wrapping at 1024px was a minor observation on 2026-12-10. This reviewer measured the whole header and rated it P1.
- **Not re-checked:** the delete-campaign button's disabled reason during a live session.
