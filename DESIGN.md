# DESIGN.md

Decisions behind the look of Momo UI. Components keep them in tokens of
[`@momo-framework/themes`](https://github.com/momo-framework/ui-themes) and in `src/styles`; apps inherit
them and do not add their own colours, fonts or shadows. The rules these decisions follow are in
[AI-DESIGN.md](https://gitlab.com/anidzen/design-assets/-/raw/main/design-style/AI-DESIGN.md), the
text in the interface follows [AI-TEXT.md](https://gitlab.com/anidzen/design-assets/-/raw/main/writing-style/AI-TEXT.md).

## Product

Momo UI is the face of CRMs built on Momo: the desk of a clinic, the panel of a seller, the back
office of a service. The person on the screen did not choose the tool, keeps it open for a working
day and repeats the same ten actions hundreds of times.

| Screen | Who | Task | Main thing on screen |
| --- | --- | --- | --- |
| List | operator, daytime, a large monitor | find a record, act on many at once | a table with a filter |
| Record | operator or manager | read and change one patient, order or client | the fields and the history |
| Call or event window | operator, under time pressure | answer, transfer, write down in seconds | one or two actions |
| Settings | administrator, rarely | change a reference list correctly once | a form |

What the person fears: losing input, acting on the wrong row, not seeing that something failed.
Hence: statuses always carry a word, destructive actions are marked and confirmed, errors say the
reason and the way out, every toast, an error one included, hides after 2 seconds.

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
| Accent | `primary-*` | the main action, selection, focus ring; never decoration |
| Status | `positive`, `negative`, `warning`, `info`, `neutral` | always with a word next to it |

Every preset passes the same contrast test with each of the 17 primaries, each of the 6 surfaces
and `noir`, in both schemes: text from 4.5:1 to 7:1, input edges and the focus ring from 3:1.

## Presets

A preset is a design language. Colours are chosen apart (`primary`, `surface`), so the same desk
can be Material in teal or Carbon in the brand blue of a client without a line of CSS.

| Preset | Shape | Surfaces | Hover, press, focus | Navigation | Type |
| --- | --- | --- | --- | --- | --- |
| `material` (default) | pill buttons, 4 px fields, 12 px cards | soft shadows instead of lines | state layers of 8 and 12 %, ripple | pill on the active link | Roboto |
| `aura` | 6 px | lines and a hint of shadow | shade, a soft halo around the field | grey active link | Inter |
| `lara` | 6 px, spacious | bordered, striped tables | wide halo of primary | tinted active link | Source Sans 3 |
| `nora` | 2 px, compact | lines | shade, outline | bar on the start edge | IBM Plex Sans |
| `fluent` | 4 px, semibold buttons | layered shadows | accent line under the field | short bar on the edge | Segoe UI, Noto Sans |
| `carbon` | square | filled fields, no table frame | inset focus frame | bar on the edge | IBM Plex Sans |
| `ant` | 6 px, 32 px controls | lines | thin halo, primary edge on hover | tinted active link | system fonts |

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

## Forbidden here

- Gradients and gradient text; glass and `backdrop-blur`; glow and blurred blobs.
- A coloured stripe on the side of a card as decoration.
- Stat tiles with numbers that do not come from the API.
- A card around a table row, a card inside a card.
- Emoji instead of icons; icons from more than one set or of different stroke widths.
- Capitalised eyebrows over headings; counters that animate a number up.
