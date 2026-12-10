Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Settings panel (re-score, 2026-12-10)

**Design Health Score: 31/40 — Good.** Phase 2 (2026-11-13) scored 23/40; change: +8. P0 issues: 0 (Phase 2: 0). P1 issues: 0. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Unnamed toggles; account fields save nothing.

## How it was reviewed

Browser, demo mode.
- Phone 375x812: midnight (player and DM role, top and scrolled), vellum (after picking it in the panel's own theme picker).
- Desktop 1024x768 midnight (player role).
- Candlelit not viewed on this surface.
- Demo mode hides two blocks, read from `settings-panel.component.html` only: "Password / Change" (current, new, confirm, with a "At least 8 characters." hint) and "Admin · Reset Links".

## Design Specificity Verdict

**LLM assessment:** A well-behaved slide-over that belongs to the system: gold caps section titles, Newsreader setting names with a one-line sub-text, three miniature theme swatches that preview each palette, toggles in gold. The content is the generic settings list of any app, but the theme swatches and the "View as Player / Dungeon Master" switch at the very top make it this product's. Nothing here needed more personality than it has.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `settings`): midnight 1 found, 1 allow-listed, 0 reported; vellum 1 found, 0 allow-listed, 1 reported; candlelit 1 found, 1 allow-listed, 0 reported.

Reported, after the allow-list:

- `low-contrast` (advisory) on `button.active`: 4.3:1 (need 4.5:1) — text #714d1c on #d3c29c (vellum). Note: known vellum near-miss, still open.

**Checked by measurement (parent, after the review was read):**

- The detector reports one advisory in vellum: `.seg-mini button.active` at 4.3:1. It is a known near-miss and still open.
- Not re-measured by the parent: the 28x28 close button and the pinned Sign Out.
- Phase 2 headline: the toggles are now named through `aria-labelledby`. The account fields are still read-only, now with a line saying so.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | Theme applies instantly to the whole app, switches and segments show state; a role change repaints the page behind the panel with no word of confirmation, and nothing says whether a choice is saved to the account or this device. |
| 2 | Match with the real world | 3 | "View as", "Critical fanfare — celebrate natural 20s" are right; "ELI5 spells" is internet shorthand, and "Default theme" is simply the theme. |
| 3 | User control and freedom | 3 | ✕, Escape and the scrim all close; every setting reverses in one tap; Sign Out is immediate with no confirm. |
| 4 | Consistency and standards | 3 | The role switch's active state is violet/gold for Player but celestial blue for Dungeon Master; it is coded as `role="tab"` although it is a setting; Digital / Manual are 29px tall beside 50px and 78px neighbours. |
| 5 | Error prevention | 3 | Low-risk surface; Sign Out is pinned in the thumb zone on every scroll position while Close is a 28px target in the far top corner. |
| 6 | Recognition rather than recall | 4 | Every option is visible with a plain sub-line and the theme buttons are previews, not names. |
| 7 | Flexibility and efficiency | 3 | Themes and three dice preferences are real customisation; on a phone the role switch is three taps deep (menu, account row, role). |
| 8 | Aesthetic and minimalist design | 3 | The 96px "AD" avatar and name take 140px and the Account block repeats the same name as a read-only field. |
| 9 | Error recovery | 3 | Source only: password and reset errors render inline under the form (`.login-error`), success as "Password changed."; message wording not observable in demo. |
| 10 | Help and documentation | 3 | Sub-lines explain each setting; "These come from your account and can't be edited here." does not say where they can be. |
| | **Total** | **31/40** | **Good** |

## Cognitive Load

Failed checklist items: 0 of 8 (low). Largest group is Dice & Rolling with 4 rows; theme is a 3-way choice; no decision point exceeds 4 options.

## What's Working

1. **Theme picker as preview.** Three 93x78 swatches showing each theme's ground and its gold / blue marks, label underneath, `aria-pressed` on the active one; the change is instant and holds in vellum.
2. **Setting rows read in one glance.** Name in 15px Newsreader, sub-line in dim ink ("break down each roll's math"), control right-aligned; switches are 42x24 with a touch halo and are named through `aria-labelledby`.
3. **Proper dialog behaviour.** `role="dialog"` labelled "Profile and settings", focus lands on Close, Escape closes, the scroll lives inside `.slideover-body` with Sign Out pinned.

## Priority Issues

**[P2] Close is the smallest target on the panel and Sign Out is the easiest**
- What: ✕ is 28x28 at the top-right corner (y=16) with no halo; SIGN OUT is 300x44, fixed at y=746, directly under a thumb.
- Why it matters: a player who opened the panel to flip the theme between turns reaches for the bottom of the screen to leave; the only thing there signs them out of a live session.
- Fix: give ✕ a 44px hit area; add a "Done" button beside (or instead of) the pinned Sign Out and move Sign Out to the end of the scrolling body.
- Command: `adapt`

**[P2] The role switch says too little for what it does**
- What: "View as: Player / Dungeon Master" swaps the roster for the campaign list and replaces the page behind the panel, silently. Active colour differs per side; "ELI5 spells" sits inside the same group as if it were part of the role.
- Why it matters: it is the largest change a user can make in the app and looks like a display preference; a DM who taps it mid-session sees the panel unchanged and has to close it to find out what happened.
- Fix: one active style for both sides; a sub-line under the control ("Players see their characters. The DM sees campaigns."); move ELI5 to its own "Spells" row group; close the panel (or toast "Viewing as Dungeon Master") after the switch.
- Command: `clarify`

**[P3] The Account block is a dead end**
- What: DISPLAY NAME "Adventurer", EMAIL "Not set", then "These come from your account and can't be edited here."
- Why it matters: it tells the user what they cannot do and not where they can; with the header already showing the name, the block is 130px of read-only text.
- Fix: drop the block (keep the name in the header) or say who can change it ("Ask your Table Mimic admin to change these.").
- Command: `distill`

**[P3] "Default theme" and small segments**
- What: the title implies there is another, non-default theme somewhere; "DIGITAL / MANUAL" are 80x29 and 83x29.
- Fix: "Theme"; raise the segment height to 44px on touch like the role switch.
- Command: `polish`

## Persona Red Flags

**Casey (phone, one hand)**: ✕ at 28x28 in the top-right corner; Sign Out pinned where the thumb rests; Digital / Manual 29px tall.
**Jordan (first-timer)**: "View as" gives no hint that it changes the whole app; "ELI5", "adv/disadv" abbreviations; "Manual" roll style is not explained beyond "how the dice are cast".
**Sam (screen reader)**: the role control announces as tabs with no tab panel; theme buttons announce "Midnight, pressed" with no group name tying them to "Default theme" (the heading is a `span`).

## Minor Observations

- Desktop 1024px: the panel body shows a native white scrollbar on the midnight ground.
- The panel is 352px on a 375px screen, leaving a 23px strip of scrim: tappable to close but looks like a layout leftover.
- In demo mode the panel is shorter than in production; the Password and Admin blocks add a second form style (`.field` inputs) inside the settings list.

## Questions to Consider

- Why is signing out easier to reach than closing the panel?
