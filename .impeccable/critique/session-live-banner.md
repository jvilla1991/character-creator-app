Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in a second sub-agent after A finished). A was isolated from B, from every earlier report, from the plan document and from git history.

# Critique: Session live banner (re-score, 2026-12-11)

**Design Health Score: 31/40, Good.** 2026-12-10 scored 26/40 (provisional, source only); Phase 2 (2026-11-13) scored 27/40. Change since 2026-12-10: +5. Change since Phase 2: +4. P0 issues: 0 (2026-12-10: 0, Phase 2: 0). P1 issues: 0 (2026-12-10: 1). Scored on `develop` at `9b0804a`.

The scores come from separate reviews, so read a difference of 2 points or less as no change. +5 is outside that range, but read it with care: the 2026-12-10 score was given from source alone, and this is the first run in which the banner was seen in a browser.

Earlier headlines for this surface. Phase 2: Session start not announced. 2026-12-10: Scrolls out of view; never names the campaign.

## How it was reviewed

The banner cannot appear in demo mode, so its state was set through the Angular debug hook on a player's character sheet (campaign "The Veiled Compass").
- Phone 375x812 in midnight, vellum and candlelit (looked at and measured in all three), then 1024x768 and 1280x800 in midnight.
- Scrolled 700px to check the pin. Opened the character picker.
- Not seen, because none of it can be produced without a real session: the picker with no eligible character, the joining state, a join failure, and the moment the banner appears or leaves.

## Design Specificity Verdict

**LLM assessment:** Small, clear and on-brand: one line of fact, one of place, one gold button, a celestial hairline. It follows the app's pinned-bar rule exactly and it is announced. It reads as part of this product. Its one real gap is that the player cannot put it away.

**Deterministic scan:** not covered. The surface does not render in demo mode, so the scan cannot reach it.

**Checked by measurement (second sub-agent, after the review was read):**

The banner was shown the same way the reviewer showed it, by setting the component's `live` signal on Lyra Moonwhisper's sheet.

- **Confirmed.** The pin. `position: sticky; top: 64px; z-index: 30`, 343x66px at 375px, no shadow, hairline `rgb(143,180,255)`. After a 700px scroll it sat at y=64.
- **Confirmed.** Contrast in all three themes, to the second decimal. Title 11.56:1 midnight, 11.31:1 vellum, 10.18:1 candlelit. Campaign line 6.98:1, 7.83:1, 7.32:1. Button 9.26:1, 8.55:1, 9.78:1.
- **Confirmed.** It cannot be dismissed: the banner holds one button, "Join Session", 126x44px.
- **Confirmed.** The text reads "A session is live / in The Veiled Compass", and the hidden `role="status"` line reads "A session is live in The Veiled Compass. Join Session to take your place."
- **Confirmed, with the same caveat the reviewer gives.** With the injected state the sheet header's "Connect" button (343x44px) was disabled under the banner. That may be an artefact of how the state was set.
- **Partly.** "The picker lists only that campaign's characters and preselects the open one." The first half holds (the select listed 2 characters, 279x38px). The second half is not what the code does: `openPicker()` selects `eligiblePcs[0]`, the first eligible character. In demo data the open character happens to be first.
- **Confirmed in source.** The no-eligible-character case is a three-sentence paragraph with Cancel and a disabled "Join Session". With two live campaigns only the first one found is shown.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Clear and announced. With the injected state the sheet below it still said "No session running"; the reviewer could not tell if that happens for real. |
| 2 | Match with the real world | 4 | "A session is live / in The Veiled Compass / Join Session". Nothing to translate. |
| 3 | User control and freedom | 2 | No dismiss, no "later". It stays pinned on every tab for as long as the session runs. |
| 4 | Consistency and standards | 3 | Follows the pin rule. Two controls on one screen for the same act: "Join Session" here, "Connect" in the sheet header. |
| 5 | Error prevention | 4 | The picker lists only that campaign's characters and preselects one. Found nothing to fault. |
| 6 | Recognition rather than recall | 3 | Campaign is named. The picker's select clips its value at 279px. |
| 7 | Flexibility and efficiency | 3 | Two taps to join. Whether a single eligible character skips the picker was not seen. |
| 8 | Aesthetic and minimalist design | 3 | 66px of a phone screen, pinned, for the length of a session. |
| 9 | Error recovery | 3 | The template has an inline error line; it could not be produced. Scored on what the source shows. |
| 10 | Help and documentation | 3 | "Choose which character takes the field in The Veiled Compass." is enough. |
| | **Total** | **31/40** | **Good** |

## What's Working

1. **The pin.** `position: sticky; top: 64px; z-index: 30` under a 65px top bar at 375px; `top: -1px` at desktop. After a 700px scroll it sat at y=64 (phone) and y=-1 (1280px) with no gap and no content showing through. Solid fill, hairline `rgb(143,180,255)`, no shadow.
2. **Legible in every theme.** Title 16px at 11.56:1 midnight, 11.31:1 vellum, 10.18:1 candlelit. Campaign line 13px at 6.98:1, 7.83:1, 7.32:1. Button 11px Cinzel at 9.26:1, 8.55:1, 9.78:1.
3. **It is announced.** A `role="status"` line reads "A session is live in The Veiled Compass. Join Session to take your place."
4. **The primary action** is 126x44px on a phone and the banner does not overflow at 375px (343x66px, text and button on one row).

## Priority Issues

**[P2] It cannot be dismissed**
- What: the banner has one button. A player who is looking something up, or who is in two campaigns and is not playing in this one tonight, keeps a 343x66px bar (8% of an 812px screen) pinned over every tab.
- Fix: a 44px "Later" or ✕ that collapses it to a small "Live" chip in the top bar for this session.
- Command: `harden`

**[P2] Two doors, two names**
- What: on the sheet the banner's "Join Session" sits about 300px above the header's "Connect" button. With the injected state the header also read "No session running" and Connect was disabled, which contradicts the banner. That contradiction may be an artefact of how the state was set; the two names for one act are not.
- Fix: one verb, and hide the header control while the banner is up (or the reverse).
- Command: `clarify`

**[P3] The picker's select**
- What: a native select 279x38px that clips "Lyra Moonwhisper — Half-Elf Barc" at 375px. With two or three characters, radio rows would show everything and be easier to hit.
- Command: `adapt`

## Persona Red Flags

**One-handed phone user:** the Join button is at y 96 to 140, the top of the screen. A thumb reaches for it once per session, so this is tolerable.
**First-time player:** this is the clearest invitation in the app. Good.
**Game master mid-combat:** never sees it (player view only, by the template).
**Screen-reader or keyboard user:** announced on arrival; the button is a real button. The picker is a labelled dialog with focus on the select.

## Minor Observations

- At 1280x800 the banner is 878x64px and the button 126x35px. At 1024x768 it is 622x64px. No overflow.
- The mark at the left is a small outlined die; it is `aria-hidden`.
- The reviewer's own click on "Join Session" in the picker did not produce a result that can be reported: the state was injected and the picker closed under it.

## What changed since 2026-12-10

Each of that date's issues was checked against the app or the source.

- **Fixed: the call to the table could be off-screen (P1).** The banner is pinned under the top bar and stayed at y=64 through a 700px scroll.
- **Fixed: it did not say which table (P2), in part.** The second line names the campaign. Still open from that issue: with two live campaigns, only the first found is shown (`results.find(...)` in the component).
- **Fixed: not a themed surface (P3).** The fill is `color-mix(in oklch, var(--celestial) 10%, var(--surface))`, not a literal, and it measures between 6.98:1 and 11.56:1 for its text in the three themes.
- **Remains: three steps for a one-option choice, under a second name (P2).** The picker always opens, and the sheet still says "Connect" for the same act.
- **Remains: the no-character case ends in a paragraph (P3).** Read from source; it could not be shown.
- **Remains (minor):** the campaign name in the picker is an `em` with an inline colour style.
- **New in this review:** no way to dismiss the banner. On 2026-12-10 that was judged right for a state; pinning the banner is what makes it matter.
