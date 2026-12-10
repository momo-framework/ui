# DESIGN.md

Decisions behind the look of Momo UI. Components keep them in tokens of
[`@momo-framework/themes`](https://github.com/momo-framework/ui-themes) and in `src/styles`; apps inherit
them and do not add their own colours, fonts or shadows. The rules these decisions follow are in
[AI-DESIGN.md](https://gitlab.com/anidzen/design-assets/-/raw/main/design-style/AI-DESIGN.md), the
text in the interface follows [AI-TEXT.md](https://gitlab.com/anidzen/design-assets/-/raw/main/writing-style/AI-TEXT.md).

## Product

Momo UI is the face of web applications built on Momo: a CRM, an admin panel, a booking page, a
personal account, a dashboard. Two people use these screens. One keeps the app open for a working
day and repeats the same ten actions hundreds of times. The other comes once a week to book, pay or
check a status and must not need a manual.

| Screen | Who | Task | Main thing on screen |
| --- | --- | --- | --- |
| List | operator, daytime, a large monitor | find a record, act on many at once | a table with a filter |
| Record | operator, manager or the owner of an account | read and change one order, client or profile | the fields and the history |
| Live event | operator, under time pressure | answer, transfer, write down in seconds | one or two actions |
| Form for a visitor | a client on a phone | book, sign up, pay | one column of fields and one button |
| Settings | administrator, rarely | change a reference list correctly once | a form |

What the person fears: losing input, acting on the wrong row, not seeing that something failed.
Hence: statuses always carry a word, destructive actions are marked and confirmed, errors say the
reason and the way out. A toast hides after 2 seconds, an error stays until it is closed: a message
about a failure that vanished on its own breaks WCAG 2.2.1 and hides the failure.

## Direction

A working desk. Quiet neutral surfaces that step in lightness, one accent spent on the main action,
selection and focus. Surfaces separate by lines of one pixel or by soft shadows, as the preset
decides, never by both. Tables instead of cards. Motion short and only where something changed.

Three words: quiet, dense, checkable.

The dark scheme is written next to the light one, not inverted: surfaces get lighter with
elevation, accents move to lighter steps, text is never pure white.

## Colour

Tokens in OKLCH on one lightness ladder; roles, not values, in components.

| Role | Token | Why |
| --- | --- | --- |
| Page | `surface-canvas` | one step darker than panels, so a table stands out without a shadow |
| Panels, tables | `surface-base` | the lightest surface in light, separated by a line |
| Inset | `surface-sunken` | code, fields to copy, tracks |
| Edges | `border-subtle`, `border-default`, `border-strong` | `strong` on inputs, 3:1 against `surface-base` |
| Text | `text-default`, `text-muted`, `text-subtle` | from 4.5:1 to 7:1 in both schemes, checked by tests |
| Accent | `primary-*`, `accent-*` | the main action, selection, focus ring; never decoration. `accent` exists in presets that ring focus in another colour, such as `primer` |
| Status | `positive`, `negative`, `warning`, `info`, `neutral` | always with a word next to it |

Every preset passes the same contrast test with each of the 17 primaries, each of the 6 surfaces
and `noir`, in both schemes: text from 4.5:1 to 7:1, input edges and the focus ring from 3:1.

## Presets

A preset is a design language. Colours are chosen apart (`primary`, `surface`), so the same desk
can be Material in teal or Carbon in the brand blue of a client without a line of CSS.

Each preset follows the public specs of the system it is named after: radii, density, focus,
fields, menus and fonts. The radii are of controls and of surfaces; buttons and navigation can have
their own, such as the pill buttons of `material`.

| Preset | Radii | Density | Hover and press | Surfaces | Type |
| --- | --- | --- | --- | --- | --- |
| `material` (default) | 4px, 12px | comfortable | state layers, ripple | shadow | Roboto |
| `aura` | 6px, 10px | comfortable | shade | shadow | Inter |
| `lara` | 6px, 6px | spacious | shade | line | Source Sans 3 |
| `nora` | 2px, 3px | compact | shade | line | IBM Plex Sans |
| `fluent` | 4px, 8px | compact | shade | shadow | Segoe UI Variable, Noto Sans |
| `carbon` | 0px, 0px | comfortable | shade | line | IBM Plex Sans |
| `ant` | 6px, 8px | compact | shade | line | system fonts |
| `cupertino` | 10px, 14px | spacious | shade | shadow | system fonts |
| `primer` | 6px, 6px | compact | shade | line | system fonts |
| `geist` | 6px, 8px | compact | shade | shadow | Geist |
| `polaris` | 8px, 12px | compact | shade | shadow | Inter |
| `spectrum` | 8px, 10px | comfortable | shade | line | Source Sans 3 |
| `lightning` | 4px, 4px | compact | shade | shadow | Salesforce Sans |
| `clarity` | 3px, 3px | compact | shade | line | Noto Sans |
| `fiori` | 8px, 12px | comfortable | shade | shadow | 72 |
| `bootstrap` | 6px, 6px | comfortable | shade | line | system-ui |
| `mantine` | 4px, 8px | comfortable | shade | shadow | system fonts |
| `chakra` | 6px, 8px | spacious | shade | shadow | Inter |
| `soft` | 14px, 24px | spacious | shade | shadow | ui-rounded |
| `paper` | 2px, 2px | spacious | shade | line | Charter |
| `brutal` | 0px, 0px | comfortable | shade | shadow | IBM Plex Sans |
| `terminal` | 0px, 0px | compact | shade | line | IBM Plex Mono |
| `classic` | 0px, 0px | compact | shade | shadow | Tahoma |

Where a system splits the main action from focus and selection, the preset keeps both: `primer`
has green primary buttons and a blue focus ring, as GitHub does.

Material is the default because a working day in it reads as Google Workspace: familiar to the
person at the desk, calm on a large monitor, and far from the flat grey look of generated
interfaces. Armenian falls back to Noto Sans Armenian in every preset. Monospace only for what is
copied character by character: ids, keys, codes.

## Scales

- Text: ratio of about 1.25 between steps; numbers in tables and badges with tabular figures.
- Density is a switch of every preset: controls of 28, 32, 40 px (`compact`), 32, 36, 44
  (`comfortable`), 36, 40, 48 (`spacious`).
- Radii: small for badges and boxes, control for inputs, surface for panels and dialogs; buttons
  and navigation have their own token, so pills and square fields can live together.
- Motion: 70 to 120 ms for hover and toggles, 140 to 300 ms for overlays, eased out; everything
  optional off under `prefers-reduced-motion`, the ripple too.

## Writing direction

The kit is written in logical properties. Under `dir="rtl"` menus and tooltips mirror, side panels
at the `end` and the drawer come from the left, the thumb of a switch runs the other way, arrows of
pagination turn. Phones, e-mail addresses and numbers keep left to right inside an RTL page.

## Components

Required states on every component: hover, `focus-visible` (ring of the preset, never removed
without a replacement), pressed, disabled, loading, error next to the field, empty with an action,
long text that truncates or wraps on purpose.

## Stylesheets

- One file per component, `src/styles/components/<block>.css`, named after its block class: every
  rule of `.m-button` and its parts lives in `button.css`, its `@media` and forced-colors rules too.
- `reset.css`, `tokens.css`, `base.css` and `utilities.css` hold only what no component owns: the
  reset, tone variables, theme transitions, scrollbar and visually hidden helpers.
- `index.css` only imports. Prettier formats every sheet, one declaration per line.
- `test/sheets.spec.ts` checks where each rule lives, `pnpm lint` checks the format.
- Every story is measured in every preset and density: an icon stands in the middle of its button,
  a control of size `sm`, `md` or `lg` is as tall as the scale (`test/story-geometry.ts`).

## Forbidden here

- Gradients and gradient text; glass and `backdrop-blur`; glow and blurred blobs.
- A coloured stripe on the side of a card as decoration.
- Stat tiles with numbers that do not come from the API.
- A card around a table row, a card inside a card.
- Emoji instead of icons; icons from more than one set or of different stroke widths.
- Capitalised eyebrows over headings; counters that animate a number up.
