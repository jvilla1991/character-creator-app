---
name: Table Mimic
description: An astral chart for a D&D table — gold and starlight on deep midnight, in three themes.
colors:
  bg: "#080b18"
  bg-2: "#0d1224"
  surface: "#131934"
  surface-2: "#1a2148"
  surface-3: "#232b58"
  border: "#2a3464"
  border-soft: "#1f2548"
  text: "#ece3cc"
  text-2: "#b8b2a0"
  text-dim: "#9195af"
  placeholder: "#9195af"
  gold: "#d4b06a"
  gold-2: "#e8c98a"
  gold-deep: "#8a6a3a"
  celestial: "#8fb4ff"
  celestial-2: "#c0d4ff"
  celestial-deep: "#3a5aa0"
  crimson: "#d67c7b"
  emerald: "#6fa872"
  violet: "#a189d5"
typography:
  display:
    fontFamily: "Cinzel, serif"
    fontSize: "48px"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "0.04em"
  headline:
    fontFamily: "Cinzel, serif"
    fontSize: "24px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.04em"
  title:
    fontFamily: "Cinzel, serif"
    fontSize: "16px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "0.05em"
  body:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Cinzel, serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.18em"
  numeric:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0em"
rounded:
  sharp: "2px"
  panel: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  pill: "999px"
spacing:
  2xs: "2px"
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  2xl: "14px"
  3xl: "20px"
components:
  button:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.sharp}"
    padding: "9px 14px"
  button-hover:
    textColor: "{colors.gold}"
  button-primary:
    textColor: "{colors.gold-2}"
    typography: "{typography.label}"
    rounded: "{rounded.sharp}"
    padding: "9px 14px"
  button-primary-hover:
    textColor: "{colors.text}"
  input:
    backgroundColor: "{colors.bg-2}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.sharp}"
    padding: "9px 12px"
  panel:
    textColor: "{colors.text}"
    rounded: "{rounded.panel}"
    padding: "18px 20px"
---

# Design System: Table Mimic

## Overview

**Creative North Star: "The Astral Chart"**

Table Mimic reads as a star chart kept by a cartographer who also runs a dungeon. The ground is
deep midnight; the marks on it are gold leaf and starlight blue. Sigils and faint radial washes
sit behind the content like constellations drawn on the page, never competing with it. The
register is arcane and cosmic rather than bookish — this is an instrument for navigating a
campaign, not a rulebook to be read.

The system is **restrained by intent**. Chrome is thin: hairline borders, near-sharp corners, a
single hairline-bordered panel that repeats everywhere. Colour does the work that borders and
boxes do in other systems — the accent is scarce and meaningful, and ornament is confined to the
background. Depth is tonal, never lifted.

One thing makes this system unusual and governs everything else: **it ships three complete
themes**, and all three are first-class. The token names below are constant; their values are
redefined per theme. A screen that only holds together in the default theme is not finished.

**Key Characteristics:**

- Gold and starlight accents on a deep midnight ground, with two sibling themes
- Inscriptional caps (Cinzel) for labels, editorial serif (Newsreader) for prose, mono for numbers
- Near-sharp corners (2–3px); pills reserved for status
- Tonal depth through three stacked surface steps, never drop shadows
- Glow is a state signal, not decoration
- Dense by nature — built for glanceable reading on a phone at a table

## Colors

A cold, deep ground carrying two warm-and-cool accents, plus a small semantic set. Values in the
frontmatter are the **midnight** theme, which is the default defined on `:root`.

### Primary

- **Arcane Gold** (`#d4b06a`): the signature accent. Active states, focus borders, headings that
  need weight, the primary button's border and label, currency and treasure. Its lighter sibling
  **Gilt** (`#e8c98a`) carries primary button labels; **Deep Gilt** (`#8a6a3a`) exists only
  inside gradients and tints and is never used as text.

### Secondary

- **Starlight** (`#8fb4ff`): the cool counterweight. Selection, links, informational emphasis,
  and the celestial wash behind the login and empty states. **Pale Starlight** (`#c0d4ff`) and
  **Deep Starlight** (`#3a5aa0`) extend it for hover and recessed use.

### Tertiary

- **Rose Crimson** (`#d67c7b`): damage, errors, destructive actions, the bloodied health bar.
- **Moss Emerald** (`#6fa872`): healing, success, "play" affordances.
- **Thistle Violet** (`#a189d5`): a third categorical accent used sparingly for chips and tags.

### Neutral

- **Void** (`#080b18`) and **Deep Void** (`#0d1224`): the page ground and the inset ground that
  inputs sit on.
- **Astral Surface** (`#131934`), **Raised** (`#1a2148`), **Highest** (`#232b58`): the three
  stacked surface steps that carry all elevation.
- **Constellation Line** (`#2a3464`) and **Faint Line** (`#1f2548`): hairline borders and
  dividers.
- **Parchment Ink** (`#ece3cc`), **Muted Ink** (`#b8b2a0`), **Dim Ink** (`#9195af`): the text
  ramp, strongest to faintest.

### Named Rules

**The Three Themes Rule.** `midnight` (default), `vellum` (light parchment) and `candlelit`
(sepia) redefine every token above under a `[data-theme]` selector. Never write a literal colour
in a component — the token is the only interface. A change verified in one theme is unverified.

**The AA Floor Rule.** Every text token clears 4.5:1 against every surface token, in every theme
— 135 combinations, enforced by `npm run check:contrast` in CI. Adding or darkening a token
without re-running it is how this breaks.

**The Scarce Accent Rule.** Gold marks what is active, valuable, or focused. When most of a
screen is gold, none of it is.

**The Ramp Separation Rule.** The three text steps sit roughly 1.4× apart in contrast. Fixing a
contrast failure by sliding one step toward another collapses the ramp; move its neighbour too.

## Typography

**Display Font:** Cinzel (with `serif` fallback)
**Body Font:** Newsreader (with `Georgia, serif`)
**Label/Mono Font:** JetBrains Mono (with `monospace`)

**Character:** Cinzel is an inscriptional Roman capital — it reads as carved rather than written,
and it carries every heading and label. Newsreader is an editorial serif that keeps long prose
(spell descriptions, background text) readable at small sizes. JetBrains Mono appears only where
numbers must align: hit points, ability scores, dice results, currency.

### Hierarchy

- **Display** (Cinzel 600, 48px, 1.1, 0.04em): the drop capital and the largest dice result. Rare.
- **Headline** (Cinzel 600, 24–36px, 1.2, 0.04em): page titles. A page-level empty state has its
  own quieter title; see Empty States.
- **Title** (Cinzel 500, 16–18px, 1.3, 0.05em): modal titles, section headings.
- **Body** (Newsreader 400, 13–15px, 1.45): all prose, always upright. Flavour text, hints and
  sub-lines are the same face one step down the text ramp, not a slanted one.
- **Label** (Cinzel 500, 11px, 0.18em, uppercase): buttons, panel titles, tabs. Field labels
  are the one exception and run a step heavier (600, 12px, 0.14em) — see Inputs / Fields.
- **Numeric** (JetBrains Mono 500, 13px, tabular): any figure that is compared or totalled.

### Named Rules

**The 11px Floor Rule.** No functional text ships below 11px. Letterspaced micro-labels are
functional text and are not exempt; being on the scale does not launder a legibility failure.

**The Tracking Ladder Rule.** Tracking rises as size falls: 0.04em on display, 0.05em on titles,
0.18em on buttons, 0.22em on the smallest eyebrow labels. Uppercase Cinzel below 12px without
tracking is illegible.

**The No Italics Rule.** Nothing is set in italic or oblique, in any theme (owner decision,
2026-11-18). No stylesheet or template declares `font-style: italic`, no italic font face is
loaded, and the elements a browser slants by default (`em`, `i`, `cite`, `dfn`, `address`, `var`)
are reset to upright once, globally, in `src/styles.css`. Secondary text (hints, sub-lines, empty
states, notes, flavour) is told apart from the line above it by, in order of preference:

1. one step down the text ramp (`text` → `text-2` → `text-dim`);
2. one step down the `--text-*` scale, never below the 11px floor;
3. weight (Newsreader 400 against 500 or 600);
4. an accent token, only where the text carries that meaning (crimson for an error, celestial
   for a magic item, gold for a title).

Two lines that share family, size, weight and colour are one line to the eye; when a note sits
under a meta line, the note (someone wrote it) takes `text-2` and the meta (generated) keeps
`text-dim`. Emphasis inside a sentence stays an `<em>` and steps *up* the ramp to `text`; a
run-in label ("At higher levels.") also takes weight 600. `npm run check:tokens` fails on any
italic declaration under `src/`.

## Layout

A two-column application shell: a fixed roster/navigation rail beside a flexible content column
(`grid-template-columns: 320px minmax(0, 1fr)`), narrowing to 260px below 820px and collapsing to
a drawer below that. The page itself does not scroll — `body` is `overflow: hidden` and each
panel owns its own scroll region, so the chrome stays put while content moves.

The spacing rhythm is a 2px grid built on **8px**, by far the most-used gap (62 occurrences),
with 4px and 6px for tight intra-component grouping and 10–14px between groups. Panels pad
18–20px.

The scales above are declared as `--space-*`, `--radius-*`, `--text-*` and `--track-*` tokens in
`src/styles.css`, theme-independent (unlike the colour tokens, which are redefined per theme).
They were extracted from values the implementation already used, so defining them changed
nothing visually; most existing declarations still carry raw px and migrating them is a separate
pass. The type scale deliberately has **no step below 11px** — naming a smaller size would
launder the floor. No font size below 11px remains in `src/` (Phase 3 type-floor slice): every
former 7–10px label is `var(--text-2xs)` with `--track-label` or `--track-micro`, and
`npm run check:tokens` (run in CI) fails on any px or rem size below 11px. New or
touched font sizes should consume `--text-*` rather than raw px. Spacing and radii are still raw
px.

Breakpoints observed: 820px (shell collapse), 640px, 560px, 480px.

**Reduced motion.** One global rule in `src/styles.css` honours `prefers-reduced-motion: reduce`
for the whole app: every animation and transition collapses to an instant change, and infinite
animations run once and stop. The dice roller, dice launcher and conditions panel add their own
handling on top of it.

### Named Rules

**The Panel Owns Its Scroll Rule.** The shell never scrolls. A new surface that needs to scroll
scrolls inside its panel, not by growing the page.

**The Pinned Bar Rule.** What has to survive a scroll pins under the shell's top bar: the
session's turn bar (whose turn, and the button that passes it) and the live-session banner. A
pinned bar sits at `top: calc(var(--shell-top) - 1px)` with `z-index: 30` (under the phone's top
bar at 90 and every dialog at 100), on a solid surface with a hairline border and no shadow.
`--shell-top` is the phone top bar's height, and 0 where the shell has none. One pinned bar per
screen, one row tall.

**The Folded Header Rule.** On a phone the character sheet's header is its full self on the Sheet
tab only. On every other tab it folds to one 44px row (portrait, name, class line, menu), so the
tab's own content starts on the first screen.

**The Phone Is The Table Rule.** Players hold phones during play. Any session surface must stay
workable at 375px — dense is acceptable, cramped and clipped are not. `npm run scan:design` (run
in CI) reports any screen whose content is wider than the screen at 375px (`page-overflow`).

## Elevation & Depth

This system is **tonally layered, not lifted**. Depth comes from three stacked surface tones
(`surface` → `surface-2` → `surface-3`) separated by hairline borders, plus a translucent panel
(`color-mix(surface 75%, transparent)` over `backdrop-filter: blur(4px)`) that lets the sigil
background show through. Cards do not float.

Glows exist, but they are **state**, not decoration: a focused input takes a gold glow; an active
or live element takes the celestial one. A glow at rest is a bug.

### Shadow Vocabulary

- **Ambient page shadow** (`box-shadow: 0 8px 32px rgba(0,0,0,0.5)`): modals and drawers only —
  the one place something genuinely sits above the page.
- **Focus glow, gold** (`box-shadow: 0 0 18px rgba(212,176,106,0.22)`): input focus, primary
  button.
- **Live glow, celestial** (`box-shadow: 0 0 20px rgba(143,180,255,0.25)`): active session state.

### Named Rules

**The Glow Is State Rule.** Glow signals focus, activity, or liveness. Never apply it to make
something look richer at rest.

**The One Standing Glow.** Exactly one element breaks the rule above by design: the primary
button carries the gold glow at rest, because on a dark ground it is how the committing action
announces itself. It is the only standing glow in the system. A second standing glow is a bug,
and a celestial glow at rest is always a bug.

The detector reports this as `dark-glow` and it is **expected output, not a defect** — those
findings are the primary button. It is deliberately *not* suppressed: the rule has no
value-level ignore, so silencing it would also stop it catching celestial rest glows, which are
the failures worth knowing about. Read `dark-glow` findings by checking which element they sit
on before treating them as new.

## Shapes

Corners are **near-sharp**. 2px is the house radius (buttons, inputs, tabs, chips); panels use
3px; 4–8px appears on larger nested containers; `999px` pills are reserved for status and count
badges, and `50%` for avatars and dice. Nothing in the system is softly rounded.

Borders are hairlines — 1px, in `border` or a `color-mix` of an accent at 35–55% — and they do
the structural work that shadows do elsewhere. Panels carry a faint sigil geometry behind the
content at 6–12% opacity, clipped to the panel.

### Named Rules

**The Hairline Rule.** Structure is drawn with 1px borders and tone. If a boundary needs more
than a hairline to read, the tones on either side of it are wrong.

## Components

### Buttons

- **Shape:** near-sharp (2px radius)
- **Base:** transparent background, 1px `border` hairline, `text-2` label, Cinzel 11px uppercase
  at 0.18em, padding 9px 14px
- **Hover / Focus:** label shifts to gold, border brightens; `transition: all .15s`
- **Primary:** a vertical gradient mixing `gold` 30% and `gold-deep` 25% into `surface-2`, gold
  border, `gold-2` label (`gold-deep` in the vellum theme), gold focus glow. Hover deepens the
  mix to 40%/30% and shifts the label to `text`.
- **Danger / Play:** same base with `crimson` / `emerald` label and a 50–55% accent border;
  hover fills with the accent at ~20%.
- **Disabled (every variant):** the hairline turns **dashed** and both border and label drop to
  `text-dim`; no fill, no glow, no hover, `cursor: not-allowed`. Dashing is the cue that does not
  rely on colour, and `text-dim` clears 4.5:1 on every surface, so the boundary clears 3:1 in all
  three themes. Do not fade a disabled button with `opacity`; that drops the boundary below 3:1.
- **Keyboard focus:** controls without their own focus state take a 2px `gold` outline at a 2px
  offset (`:focus-visible` only). Inputs keep the gold border and glow.

### Dialogs

- **Shell:** `<app-modal>` — the `.modal` box, an `<h2>` title (Title style) that names the
  dialog, a close button top-right, and a `celestial` or `crimson` tone for the border and title.
- **Close button:** one shape everywhere a surface can be dismissed: a 14px stroke cross in a
  square, transparent button, top-right. The square is 36px with a mouse and **44px on a phone
  or any touch screen** (`max-width: 820px` or `pointer: coarse`); the cross stays 14px, only
  the target grows. Two shared classes carry it, `.modal-close` (dialogs) and `.slideover-close`
  (the Settings panel); the drawer uses the same 44px. Do not size a close button in a
  component, and do not use a text "✕" for one.
- **Behaviour** (`appDialog`, shared by the shell and by dialogs with their own chrome): Escape
  closes the topmost dialog only, focus moves in on open and returns to the opener on close, Tab
  stays inside. A blocking dialog (the players' rest vote) drops the close button and ignores
  Escape.
- **Title gap:** 16px under the title, set once in `styles.css` (`.modal-title`, `.modal-head`).
  A sub-line that belongs to the title (`.modal-sub`) follows at 4px instead. Do not space a
  dialog's first field by hand. A dialog that already spaces its children with a flex or grid gap
  sets `--modal-head-gap: 0px` (the loot split) so the two do not add up.
- **A dialog that scrolls has one scroll.** A long list inside it (the level-up spell list) runs
  its full length in the dialog's own scroll, never in a second scroll box. When the dialog's
  commit button can be scrolled out of view, the action row is pinned to the dialog's foot
  (`.level-up-foot`: `position: sticky`, solid `surface`, a `border-soft` hairline on top, no
  shadow) together with the list of what is still open, and `scroll-padding-bottom` keeps a
  control reached with Tab clear of it.

### Menus

- **Shape:** a 36px `.btn.icon` menu button (44px on touch and on a phone) opens a small panel
  anchored under its right edge: `surface-2` ground, a `border` hairline, 3px corners and the
  ambient modal shadow, the one raised surface in its row. Items are Newsreader 15px in `text`
  with a 16px stroke icon in `text-2`, 40px tall (44px on touch); a destructive item sits last,
  below a hairline divider, in `crimson`.
- **Behaviour:** a click toggles it; a click outside, Escape, Tab or choosing an item closes it.
  Opening focuses the first item, the arrow keys, Home and End move between items, and Escape
  or a choice returns focus to the button, so a dialog an item opens hands focus back to
  something still on the page. Near the foot of the screen the panel opens upward. Built once,
  as `app-action-menu`: the host passes the items and a label that names what the menu acts on
  ("More actions for Silver sword"), and gets back the id of the one chosen. Do not build a
  second menu.
- **An item that is off stays in the list** with its reason under it in `text-dim` (Attune, with
  three items attuned). It is `aria-disabled`, not removed and not explained in a tooltip, and
  its label drops to `text-dim` without an opacity fade.
- **What goes in the sheet's menu:** what is done to a character rather than with it (portrait,
  rename, the DM's level-up grant, delete). An item shows only to whoever the server lets do
  it: delete is the owner's alone, so a DM viewing a member's sheet gets no delete and no
  divider. Everyday play actions stay buttons in the row.
- **Rows of a list (The One Action Per Row Rule):** a row shows at most one button, the thing
  most often done to it (Equip on a sword), and a menu button for the rest. A row whose main
  action does not apply shows the menu button alone; it never shows a button that does nothing.
  The destructive item is in the menu, last, so it takes two taps. When an action moves the row
  (equipping sends it to another group), focus follows the row.

### Toasts

- **Two kinds.** A confirmation (`NotificationService.notify`) has a `celestial` hairline, an "i"
  mark and a small ✕; it clears itself after 4 seconds on screen and a tap anywhere on it dismisses
  it. A failure (`NotificationService.error`) has a `crimson` hairline, a warning triangle and a
  worded "Dismiss" button; it stays until that button is pressed. Shape, mark and wording differ,
  so colour is never the only cue.
- **Queue, never replace.** A new message does not overwrite the one before it. Up to three show
  at once, oldest first, on a solid `surface-2`; the rest wait, and a "2 more waiting · Dismiss
  all" row appears. The same message raised twice is one toast.
- **Live regions.** Two always-rendered regions speak them: `role="status"` for a confirmation,
  `role="alert"` for a failure. The visible toast text is `aria-hidden` so it is not read twice.

### Chips

- **Style:** pill (`999px`) or 2px, accent text on an 8–18% `color-mix` of the same accent, with
  a 35–50% accent border. Used for conditions, tags, and counts.
- **State:** selected chips raise the fill, not the border.
- **Filters over a long list:** square 2px tabs (Cinzel 11px, `text-dim`; the pressed one takes
  the gold fill and `gold-2`), in a `role="group"` with `aria-pressed`, 44px tall on a phone. One
  per value present, plus "All", and none at all when there is only one value. A search looks
  through every value. Used for spell levels (`app-spell-picker` with `levelFilter`, and the
  wizard's spells step).

### Portraits

- **Style:** a `50%` `.portrait` circle (the sheet's 124px with the 2px gold ring, the
  roster's 36px) filled by `app-pc-portrait` with the uploaded picture; without one the sheet
  shows the unknown silhouette in the surface tokens and the roster keeps the initials on the
  tint. The camera button on the sheet portrait opens the Character Portrait dialog, which
  saves a 512px JPEG of a round crop.

### Cards / Containers

- **Corner Style:** 3px (`panel`)
- **Background:** `surface` at 75% over a blurred backdrop
- **Shadow Strategy:** none — see Elevation & Depth
- **Border:** 1px `border`
- **Internal Padding:** 18–20px

### Inputs / Fields

- **Style:** `bg-2` inset ground, 1px `border`, 2px radius, Newsreader 15px, padding 9px 12px
- **Label:** Cinzel 600, 12px uppercase at 0.14em, `text-2`, 6px below. One step above the
  generic Label role on weight, size and ink, because a field label is read to use the form;
  `text-dim` passed 4.5:1 here and was still hard to read on a phone
- **Disabled:** value in `text-2` at `opacity: 1` (with `-webkit-text-fill-color`, which iOS
  uses instead of `color`), hairline turns dashed, `cursor: not-allowed`. Never left to the
  browser default, which dims the whole control
- **Placeholder:** the dedicated `placeholder` token at `opacity: 1` — never the browser default,
  which fails contrast
- **Focus:** gold border plus the gold glow
- **Hint:** a rule the field enforces ("At least 8 characters.") is a `.field-hint` line under the
  control, 12px `text-dim`, bound with `aria-describedby`. A placeholder is an example, never the
  rule: it disappears on the first keystroke.

### Help

- **Where rules live:** nothing a player needs may live only in a `title` tooltip. A phone never
  shows one, and a disabled button shows none on any device. Put the rule in plain text, or behind
  the `app-context-help` button ("?"): a tooltip on hover and focus, a small dialog on tap.
- **Placement:** one "?" per panel, in the panel header, or directly beside the disabled button it
  explains. The circle is 28px with a 44px tap halo on touch, so it sits in a dense row.
- **A disabled commit button says why:** when a dialog's primary button waits on several choices
  (the level-up's "Level Up"), the open ones are listed in plain sentences directly above the
  action row and bound to the button with `aria-describedby`. A warning that does not block (the
  wizard's unpicked spells) appears on the first press and the button then reads "Continue
  Anyway".
- **Counts over conventions:** when a mark's meaning is a convention (a filled spell-slot bar is a
  slot still available), print the count in words beside it ("3 of 4 left") instead of relying on
  the mark.

### Empty States

Two levels, one pattern each. Pick by what is empty, not by how the screen looks.

- **Page level: `<app-empty-state>`.** The main column has nothing in it at all: no character
  picked, no campaign chosen, the session still connecting. Centred in the column at 70vh: the
  120px sigil in `gold` at half strength, the `heading` as the page's level-1 heading (Cinzel
  400, 20px, 0.18em uppercase, `text`; a `role="heading"` element, not an `<h1>` tag, because
  it is deliberately smaller than a page title), one sentence under it (Newsreader 16px,
  `text-dim`, 360px at most, lines balanced), then the next step as buttons. Buttons are passed with the `emptyAction` attribute and sit in
  one centred row, 10px apart, wrapping on a phone. `[sigil]="false"` drops the mark for a state
  that passes in a moment (connecting). A screen that needs its own wording by role or by load
  result wraps it (`app-no-character`); it does not restyle it.
- **Panel level: `.panel-empty`.** A panel, list, tab or dialog has no rows. One `<p>` where the
  first row would be: Newsreader 13px (`--text-sm`), `text-dim`, left-aligned, 8px above and
  below, no box, no icon, never centred, and no single word left alone on the last line
  (`text-wrap: pretty`). In the sidebar it takes the rows' own 18px inset. The
  same line serves while the rows load ("Loading professions…", with `role="status"`) and when
  the load failed, where "Try again" is a `.btn.link` inside the sentence.
- **Which one:** if the user can still see a panel title, a filter or a form around the gap, it
  is panel level. Only an empty main column is page level. A list filtered down to nothing is
  panel level ("No spell matches that search.").
- **What it is not:** a value that happens to be empty ("No settlement", "Not chosen yet") is
  the row's own text, and a "Loading…" line inside a wizard step keeps the wizard's `.loading`.
  A warning is never set as an empty line.
- **No global `.empty` class.** It used to exist and set `min-height: 70vh`, so any component
  that named a state class "empty" grew a 568px hole (the Professions tab). Do not bring it
  back, and do not write a per-component empty class: use the two above.

### Scrollbars and Native Controls

- **Colour scheme:** each theme block in `styles.css` declares `color-scheme` (`dark` for
  midnight and candlelit, `light` for vellum), so the parts the browser draws itself (scrollbars,
  select popups, autofill, number spinners, unstyled checkboxes) match the theme. It must stay
  inside the existing `[data-theme]` block: `check:contrast` reads one block per theme.
- **Scrollbars:** thin, a `text-dim` thumb at 80% on a transparent track, set once in
  `styles.css` with `scrollbar-color` and `scrollbar-width`. The thumb clears 3:1 on every
  surface in all three themes. Do not colour a scrollbar in a component.
- **Ticks and sliders:** `accent-color` is `gold` everywhere; a component that means something
  else by its tick (the spell picker's `celestial`) sets its own.
- **A strip that scrolls sideways hides its bar and fades its edge** (`appScrollFade`): the cut
  edge fades over 32px while there is more that way, and only then, so a strip that fits shows
  no fade. Clicking or tabbing to a half-hidden item brings it fully into view. On a list that
  scrolls down (`appScrollFade="y"`, the sidebar roster) the bar stays and the edge fades over
  20px, so the last row is never sliced by the footer. A fade is a cue, never the only way to
  reach something: the strip must also scroll by touch, wheel and keyboard.

### Navigation

- **Style:** a 320px rail listing campaigns and the character roster; rows are Cinzel-named with
  Newsreader sub-text, a left gold marker on the active row, and `aria-current` set.
- **Mobile:** collapses to a drawer with a scrim below 820px. While open the drawer is a modal
  dialog (its own close button, Escape, focus in and back, the page behind `inert`).

### Vitals Bar (signature component)

A thin horizontal meter whose fill is a left-to-right `crimson → gold` gradient, dropping to flat
`crimson` when bloodied. It is the clearest expression of the system: a single hairline-bounded
strip carrying state through colour alone.

## Do's and Don'ts

### Do:

- **Do** write every colour as a token. The three themes are the product.
- **Do** run `npm run check:contrast` after touching any colour token.
- **Do** keep functional text at 11px or above, and raise tracking as size falls.
- **Do** tell secondary text apart with the text ramp, a size step, weight or an accent token.
- **Do** use tone and hairlines for structure; let `surface` → `surface-2` → `surface-3` carry depth.
- **Do** keep the accent scarce — gold marks active, valuable, or focused.
- **Do** verify at 375px before calling a session surface done.
- **Do** write a failure as what did not happen and what to do next ("Could not save the note.
  Your text is still here — try again."), and an empty state as what is true plus the next step
  that exists at that width: the sidebar is a list on desktop and a drawer behind the menu button
  on a phone (`.wide-only` / `.narrow-only`).
- **Do** give a page-level empty state its next step as a button when one exists (the game
  master's "No Campaign Chosen": New Campaign, plus Open Campaigns on a phone where the list is
  a drawer). See Empty States for which pattern to use where.
- **Do** give a mark that means something by its colour a second cue: a word or a shape. The
  initiative cards say "Up" and "Next" beside the green and gold frames; an expertise dot has a
  ring a proficiency dot does not, and the Skills panel carries a two-item key.
- **Do** put any state an animation shows on the element itself too. Under reduced motion the
  animation stops at rest, so a cue that lives only in keyframes disappears. The my-turn vignette
  holds its green frame statically for this reason.

### Don't:

- **Don't** introduce a drop shadow to separate elements. Change the tone step instead.
- **Don't** leave a glow on an element at rest.
- **Don't** soften the corner language; 2–3px is the house voice, pills are for status only.
- **Don't** reach for a literal hex, `#757575`-style browser defaults included.
- **Don't** set anything in italic: not a hint, not flavour text, not a placeholder, not an
  `<em>`. `check:tokens` fails the build on it.
- **Don't** add `@angular/animations`. Motion here is CSS-only and deliberately so — the package
  was removed for 433 kB and should stay out.
- **Don't** let a fix for one theme regress another; all three ship together.

<!--
Tension worth recording: the stated component philosophy is "refined and restrained", but the
current implementation runs dense — 9–10px labels in places, tight 4–6px gaps in session panels,
and a type scale compressed into 9–16px. Treat restraint as the direction for new and reworked
surfaces rather than a description of every existing one.
-->
