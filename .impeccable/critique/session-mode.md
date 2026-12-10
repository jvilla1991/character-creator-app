Method: dual-agent (A: isolated design-review sub-agent · B: detector scan in three themes + measured browser checks, run in the parent). B ran in the parent rather than its own sub-agent; A was isolated from B and from every Phase 2 report.

# Critique — Session mode (re-score, 2026-12-10)

**Design Health Score: 26/40 — Acceptable.** Phase 2 (2026-11-13) scored 20/40; change: +6. P0 issues: 0 (Phase 2: 1). P1 issues: 2. Scored on `develop` at `2ef2612`.

The two scores come from two separate reviews, so read a difference of 2 points or less as no change.

Phase 2 headline for this surface: Whose-turn names 1.16:1 in vellum; 720px board.

## How it was reviewed

Browser, demo mode, DM role, "The Veiled Compass" > Start Session > loaded "Goblin Ambush (demo)" > Start Encounter.
- Phone 375x812 midnight: whole page in lobby and active state (clock, location, initiative board with 5 combatants, enemy/visibility/turn-cue controls, reward bar, roll log, encounter loader, shop, loot, combat log, session note).
- Desktop 1024x768 midnight: header and initiative board.
- Phone 375x812 vellum and candlelit: the initiative board in lobby state (cards, HP bars, chips, adjust row). Both hold; the active/on-deck frames were only seen in midnight.
- **The player's view of a session could not be reached in demo mode** ("Connect" stays disabled, "No session running", even with the DM session open; the DM view stays on screen after switching role). The player side was read from `session-mode.component.html` and `initiative-panel.component.html` only.

## Design Specificity Verdict

**LLM assessment:** The initiative card is authored: Cinzel name, mono "42/52 +4 81%" over the crimson-to-gold bar, AC tile, slot chips "L1 2/4", and a green frame for who is up with a gold frame for on deck, echoed by a viewport vignette. Everything around it is a long stack of forms: shop, loot, reward, enemy entry and turn-cue settings use three different button dialects and read like an admin page. The centre of gravity the product claims for this screen is not yet the centre of the layout.

**Deterministic scan** (impeccable 4.8.0, 375x812, screens: `session`, `session-encounter`): midnight 27 found, 24 allow-listed, 3 reported; vellum 20 found, 18 allow-listed, 2 reported; candlelit 26 found, 24 allow-listed, 2 reported.

Reported, after the allow-list:

- `straggler` (advisory) on `p.combat-log-note`: "session." alone on the last of 2 lines (20% of the measure) (all themes). Note: advisory only.
- `low-contrast` on `button.btn.danger`: pixel contrast 3.9:1 median 3.9:1 (need 4.5:1) on gradient background, unread layer "End Session" (midnight). Note: a pixel reading on a gradient button, in midnight only; these readings move between runs (plan §11), so measure before acting.

**Checked by measurement (parent, after the review was read):**

- **Confirmed.** The shop's "What does it sell?" control (`.seg`, `inline-flex`, `nowrap`) is 462px wide. `main` measures 499px of content in a 367px box at 375px, so the whole session page pans sideways.
- **Confirmed.** "Next Turn" (208x51) sits at y=802 with no sticky or fixed ancestor.
- **Phase 2 P0 is fixed.** The whose-turn names measure about 7.7:1 in vellum (they were 1.16:1), 9.1:1 in midnight and 8.7:1 in candlelit. The row sits on a gradient, so these are solid-ground approximations. The session screen has 0 definite contrast failures in all three themes.
- The turn frames are a 2px inset ring, green for the current turn and gold for on deck, in all three themes. No text tag says which is which, as the reviewer found.
- The 720px board from Phase 2 is gone: nothing but the shop control overflows.

## Design Health Score

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | "Live session · Active · Round 1", green/gold frames, a spoken turn region and a "Loaded Goblin Ambush (demo) into the session." toast; but the active card carries no "up" text, and on a phone the turn state is off-screen whenever the DM is in any other panel. |
| 2 | Match with the real world | 3 | Table language ("on deck", "at the table", "steady"); the page h1 is "Initiative" although the page is the whole session (shop, loot, rests, notes). |
| 3 | User control and freedom | 3 | End Session, End Encounter and removing a player all confirm (source); Close leaves the session running; no undo for an HP change other than the opposite entry. |
| 4 | Consistency and standards | 2 | Three button dialects on one screen: Cinzel `.btn`, sentence-case minis ("Add Enemy" 93x28, "Mute turn cue" 95x26, "Upload sound"), and segmented controls; white native checkboxes under "Who's at the shop?" beside gold custom ones in the reward bar; panel titles in gold caps next to "SHOP / Open a shop" eyebrow-plus-serif headings. |
| 5 | Error prevention | 3 | Load and Reward stay dashed until valid; destructive actions confirm; but the 36px remove "✕" sits 8px right of the 24px inspiration pips on every PC card, and enemy rows remove without confirm. |
| 6 | Recognition rather than recall | 2 | Five unlabelled circles per PC (inspiration) explained only by `title`; "−" means damage and "+" healing with a placeholder "HP" as the only label; "INIT 0" on unrolled goblins looks like a rolled zero. |
| 7 | Flexibility and efficiency | 2 | "Next Turn" is not sticky and has no shortcut; no way to collapse or reorder the ten panels (only Roll Log collapses); Ctrl+Enter saves a note; Select all / Clear in the reward bar. |
| 8 | Aesthetic and minimalist design | 2 | One 4,445px column on a phone; an empty "Spells (0) / Add spell" card is the first thing on the page; turn-cue sound settings (cue, mute, volume, upload) live permanently in the middle of the combat board. |
| 9 | Error recovery | 3 | Empty and blocked states say what to do ("No curated loot lists yet — prep one on the campaign dashboard."); no failure could be produced in demo. |
| 10 | Help and documentation | 3 | "?" beside Long Rest, Short Rest and the clock, and the legend line "highest acts first · green is up, gold is on deck"; inspiration and HP-adjust rules are tooltip-only. |
| | **Total** | **26/40** | **Acceptable** |

## Cognitive Load

Failed checklist items: 4 of 8 (high).
- **Single focus**: running a turn competes with clock, location, enemy entry, visibility, sound, rewards, shop and loot in one scroll.
- **Visual hierarchy**: the whose-turn board starts at y=802 on a phone, below Spells, header, clock and location.
- **Minimal choices**: each PC card exposes 11 controls (init, sheet link, HP amount, −, +, XP amount, +XP, 5 pips, ✕).
- **Progressive disclosure**: prep-time controls (Upload sound, Players see, Prepare loot from JSON) are always open during play.
Decision points over 4 options: the PC card (11 controls); shop "What does it sell?" (5); the page itself (10 panels).

## What's Working

1. **Turn state is redundant in the right ways.** Green frame on the active card, gold on the next, the same cue on the whole viewport, `aria-current` on the row and a `role="status"` sentence ("Lyra Moonwhisper's turn. Throk Ironjaw is on deck."). The legend is printed, not hidden in a tooltip.
2. **The DM's glance data is on the card.** HP as figure + percent + bar, AC, conditions and remaining spell slots per level ("L1 2/4") without opening a sheet.
3. **Guard rails where they matter.** End Session / End Encounter / kick-a-player confirm; Long Rest shows dashed with a "?" that explains why; toasts confirm loads.

## Priority Issues

**[P1] The shop's category control makes the whole session page pan sideways on a phone**
- What: `.seg` under "What does it sell?" (Weapons / Armor / Components / Gear / Transport) is `inline-flex; nowrap`, 462px wide. At 375px "Gear" is cut and "Transport" is off-screen, and `main.main` becomes 499px wide in a 367px box, so the entire page scrolls horizontally (observed: page settled 115px left, cropping every card).
- Why it matters: violates "cramped is acceptable, clipped is not"; a DM who swipes slightly diagonally loses the left edge of the initiative board.
- Fix: let the segments wrap (2 rows) or switch to a select / chips at <480px; add `min-width: 0` on the shop card and never let `main` scroll on x.
- Command: `adapt`

**[P1] On a phone the DM cannot keep "whose turn" and "Next Turn" in view**
- What: Next Turn (208x51) is at y=802, in normal flow. PC cards are about 318px tall and enemy cards 248px, so two fit per screen; with 5 combatants the board is about 1,500px and the button scrolls away after the second card.
- Why it matters: advancing the turn is the single most repeated DM action; every round costs a scroll up and back down.
- Fix: make the turn row sticky under the top bar during an encounter and print the current name in it ("Lyra's turn · Next"); collapse non-active cards to one line (init, name, HP bar, AC) and expand the adjust row on tap.
- Command: `layout`

**[P2] The session header is laid out by the character sheet's grid**
- What: `header.sheet-header` gets an inline `grid-template-columns: 1fr auto`, but `.sheet-id` is still placed in the named `id` area, which lands in the `auto` column. Result: the title block is 255px wide at x=725 with 349px of nothing to its left at 1024px, and starts at x=104 on a phone; the action buttons drop to a row below.
- Why it matters: the first thing either role sees in a live session looks broken, and "Initiative" names one panel, not the page.
- Fix: give session mode its own header (campaign name, "Round 1 · Active", End Turn / Next Turn on the right); stop reusing `.sheet-header`.
- Command: `layout`

**[P2] Who is up is carried by frame colour only on the card**
- What: active = green 1px frame, on deck = gold 1px frame; the words exist only in the legend and the screen-reader region.
- Why it matters: red-green colour-blind players at the table cannot tell the two frames apart reliably (the frames were only observed in midnight; vellum and candlelit were not checked in the active state).
- Fix: add a small tag in the card's init cell ("UP", "NEXT") using the existing chip style.
- Command: `clarify`

**[P2] Prep and settings controls sit inside the live board**
- What: "Players see", "Turn cue", "Mute turn cue", Volume slider, "Upload sound" and the enemy entry row are appended to the initiative panel; they use 26-28px controls in a different type style from the rest of the screen.
- Why it matters: product principle 3 says preparation and play are different jobs; these are set once and then cost 200px every time the DM passes them.
- Fix: move turn-cue and visibility into a "Table settings" disclosure (closed by default); restyle the mini buttons as `.btn sm`.
- Command: `distill`

## Persona Red Flags

**Casey (DM or player on a phone)**: horizontal pan from the 462px segmented control; Next Turn off-screen after two cards; 24x24 inspiration pips with a 36x36 remove "✕" 8px away; "Add Enemy" 93x28, "Mute turn cue" 95x26, enemy fields 33px tall, native 18px checkboxes in the shop.
**Alex (the DM who runs fast)**: no keyboard path for Next Turn; HP change needs a number typed then "−" (no quick −1 / −5); one-at-a-time XP inputs per card duplicate the reward bar below; no collapse for panels not in use.
**Sam (screen reader / colour)**: turn frames are colour-coded; "−" and "+" rely on aria-labels that are good ("Apply damage to Lyra Moonwhisper"), but the HP amount input is named only "HP amount" on every card (5 identical names); the percent and "/52" are separate spans.

## Minor Observations

- "LONG REST ? SHORT REST ?" wraps so the second "?" sits alone on its own line at 375px.
- "END ENCOUNTER" wraps to two lines beside Next Turn at 375px, with its icon orphaned on the first line.
- The empty "Spells (0)" card costs 190px above the header for every DM, every session.
- Inline styles and literals in the templates (`font-family: 'Newsreader', serif; font-size: 13px`) bypass the `--text-*` tokens.
- The DM also gets the green "my turn" viewport vignette while a player is up; worth confirming that is intended.
- In demo, switching role to Player leaves the DM session view on screen, and tapping a roster character while the session view is open changes the highlighted row but not the content.
- Player view (source only): End Turn, Rest, "?", Leave and Close share the header row; the player's whole sheet is embedded under "Your Character", which repeats the 420px sheet header inside the session page.

## Questions to Consider

- If the DM could see only one thing while scrolled anywhere on this page, should it be whose turn it is?
- Which of the ten panels does a DM touch more than once a session?
