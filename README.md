<div align="center">
  <img src="https://raw.githubusercontent.com/momo-framework/design-assets/main/png/mark/momo-mark-480.png" height="144px" alt="Momo">
  <h1>
    @momo-framework/ui
  </h1>
</div>

<div align="center">

  <a href="https://github.com/momo-framework/ui/actions/workflows/ci.yml">
    <img src="https://github.com/momo-framework/ui/actions/workflows/ci.yml/badge.svg" alt="CI/CD"/>
  </a>
  <img src="https://img.shields.io/badge/Vue-3.5-42B883?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue 3.5"/>
  <img src="https://img.shields.io/badge/License-AGPL--3.0-lightgrey?style=flat-square" alt="License"/>

</div>

<div align="center">
  <b>Vue components of Momo UI for CRM and work interfaces.</b><br/>
  Styled by the tokens of @momo-framework/themes, or unstyled with pass-through to any CSS.
</div>

<div align="center">
  🇬🇧 English · <a href="README.ru.md">🇷🇺 Русский</a> · <a href="README.hy.md">🇦🇲 Հայերեն</a>
</div>

---

## Features

- Two modes: styled, where `styles.css` draws every component from tokens, and `unstyled`, where the components keep behaviour, ARIA and keyboard and the app draws them
- Pass-through on every part: `pt` takes attributes, a class string or a function of the state, globally in the plugin and per instance; classes and listeners merge
- Every part carries `data-scope`, `data-part` and its state (`data-open`, `data-selected`, `data-invalid`), so CSS, tests and analytics read one source
- Keyboard and ARIA by the WAI-ARIA patterns: combobox and listbox, menu, tabs, modal dialog with a focus trap that gives the focus back, switch, sortable table headers
- Popups use fixed positioning with flipping, so a menu inside a table or a dialog is never cut by `overflow: hidden`
- Texts of the components in English, Russian and Armenian as vue-i18n messages under `momo`: with vue-i18n in the app the kit speaks through it, without it a small built-in translator reads the same files
- Runtime dependencies: Vue, the tokens and motion (GSAP, Lenis); tree-shakable ESM with types
- Twenty three presets of `@momo-framework/themes` (`material` by default, `aura`, `lara`, `nora`, `fluent`, `carbon`, `ant`, `cupertino`, `primer`, `geist`, `polaris`, `spectrum`, `lightning`, `clarity`, `fiori`, `bootstrap`, `mantine`, `chakra`, `soft`, `paper`, `brutal`, `terminal`, `classic`) with primary, surface, density, ripple and filled fields chosen apart: `app.use(MomoUI, { preset: carbon, theme: { primary: 'teal' } })`
- `useTheme()` switches the preset, the colours or any token at runtime, `ThemeScope` gives a part of the page its own preset, colours and scheme, `tokens('switch', {...})` overrides the tokens of one instance through `style`
- Ripple from the pointer on buttons, menu items, options, tabs and navigation where the theme turns it on
- RTL: logical properties everywhere, menus and tooltips mirror, side panels and the drawer come from the end, arrows turn, phones and numbers stay left to right; `dir: 'rtl'` in the plugin
- Overlays animate on GSAP through `@momo-framework/motion`, a dependency of the kit: dialogs, menus, popovers, selects, tooltips and toasts each take a preset (`motion: { overlays: { dialog: 'zoom-in' } }`), `motion: false` returns to CSS transitions, `unstyled` turns animation off. The kit re-exports the whole motion API: `Motion`, `MotionGroup`, `v-reveal`, `useSmoothScroll` and the rest
- A reset of its own in the layer `momo.reset` below everything else: `box-sizing`, no default margins, form controls inherit the font, media never overflow, `[hidden]` always hides, balanced headings, a focus ring from tokens, `interpolate-size`, reduced motion. It keeps outlines and clicks of disabled controls. `reset: false` turns it off
- The scroll bar of the page and of `.m-scrollbar` from tokens in every engine, `.m-scrollbar-none` and `.m-scrollbar-stable`
- Defaults on three levels: a prop, the nearest parent (`<Defaults :values="{ Button: { size: 'sm' } }">`, `ButtonGroup`) and the plugin (`defaults: { Button: { variant: 'outline' } }`), then the kit
- Evenness held by tests: every control (button, field, select, number, segments, code cells) has one height per size, measured in Chromium; styles take lengths, durations, shadows and colours only from tokens, use logical properties only and stay inside the layers of the kit
- Storybook at [momo-framework.github.io/ui](https://momo-framework.github.io/ui/): every component with a playground, its states and its parts, screens of a clinic CRM, a toolbar for preset, primary, surface, density, ripple, fields, scheme, direction and language, axe in the a11y panel, and a frame drawn from the tokens that switches between light and dark

## Components

- **Actions.** `Button` (solid, soft, outline, ghost, link; six tones; loading keeps the width), `ButtonGroup`, `ToggleButton`, `Menu`, `SegmentedControl`
- **Forms.** `Field` (label, hint and error wired to the control by id), `Input` with leading and trailing slots, `Textarea` with autosize, `PasswordInput` (show and hide, Caps Lock, strength and rules), `Select` (single, multiple, search, groups, descriptions, typeahead), `Combobox` that suggests from the server as you type, `Checkbox` with indeterminate and array models, `RadioGroup` with descriptions, `Switch`, `NumberInput` (a spinbutton that reads the locale), `Slider`, `PinInput` for one-time codes
- **Data.** `DataTable` (local or server sort, row selection, sticky header, density, skeleton rows, cell slots, rows open by Enter), `SelectionBar` for bulk actions, `Pagination`, `Tabs` with counts, `DescriptionList`, `Timeline`, `Stat`, `Stepper`, `Accordion` and `Collapsible`
- **Feedback.** `Alert`, `ToastViewport` with `useToast()`, `ConfirmDialog` with `useConfirm()`, `Progress`, `Spinner`, `Skeleton`, `EmptyState`, `Badge`, `Tag`, `QrCode`
- **App frame.** `AppShell` (the navigation at the start, the end, the top or the bottom, chosen by the app or by the person with `NavigationSwitcher` and kept with `persist`; it flies to its new edge; a sidebar collapses to a Material 3 rail with labels or to icons only; `reveal` hides it until the pointer reaches its edge or while the page scrolls down), `NavList` (links of vue-router or Nuxt with their active state, badges, tooltips when collapsed), `Breadcrumbs`
- **Layout.** `Stack`, `Grid` (columns by count, template or minimum width), `Container`, `Split`, `Spacer`, `AspectRatio`, `ScrollArea`, `VisuallyHidden`; gaps and paddings only from the space scale (`none`, `xxs` to `xxl`)
- **Surfaces and overlays.** `Card` (media, actions, footer, outlined, elevated or filled), `Panel`, `Dialog` (centre, or a side panel with `position="end"`), `Tooltip`, `Avatar`

## Why

A CRM lives in tables, forms and dialogs, and those are the hardest parts to get right: keyboard in a listbox, focus after a dialog closes, a menu clipped by a scrolling table, a loading button that jumps. Wrapping a general kit means fighting its styles for every client. Here behaviour and look are separate layers: behaviour and accessibility are the same for every app, the look is tokens or the app's own CSS through `pt`.

## Quick start

```bash
pnpm add @momo-framework/ui
```

```ts
import MomoUI, { ru } from '@momo-framework/ui'
import { carbon } from '@momo-framework/themes'
import '@momo-framework/ui/styles.css'

app.use(MomoUI, { preset: carbon, theme: { primary: 'teal', surface: 'stone', density: 'compact' }, locale: 'ru' })
```

```vue
<MField label="Doctor" :error="errors.doctor" required>
  <MSelect v-model="doctor" :options="doctors" searchable />
</MField>

<MDataTable
  v-model:selection="selected"
  v-model:sort="sort"
  :rows="patients"
  :columns="[{ key: 'name', label: 'Name', sortable: true }, { key: 'balance', label: 'Balance', align: 'end' }]"
  row-key="id"
  selectable="multiple"
  sorting="server"
  sticky-header
/>
```

Unstyled, with any CSS framework:

```ts
app.use(MomoUI, {
  unstyled: true,
  pt: {
    button: { root: ({ state }) => ['inline-flex h-9 items-center rounded px-3', state.variant === 'solid' && 'bg-teal-700 text-white'] },
  },
})
```

## Skill for AI agents

The package ships a skill for Claude Code and other agents that read `.claude/skills`: the rules of the kit, the layout and form patterns, and a file per component with its props, events, slots, parts and types.

```bash
pnpm exec momo-ui-skills
```

It copies the skill to `.claude/skills/momo-ui` of the project. Run it again after an update of the kit. `--list` prints what is inside.

The reference part of each component file is generated from the code at build time. The notes are written by hand in `skills/momo-ui/notes/<Name>.md`, and a test fails when a component has no note.

## Development

```bash
pnpm install
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run storybook
pnpm run build
```

`pnpm run test` runs unit tests in happy-dom and every story in Chromium with axe (`@storybook/addon-vitest`, `@storybook/addon-a11y`), then fails below 100% coverage of lines, branches and functions. Install the browser once with `pnpm exec playwright install chromium`.

## Status

0.5, maintained. Public API: the plugin and its options, the components and their props, slots and `pt` parts, `usePart`, `useDefaults`, `provideDefaults`, `useToast`, `useConfirm`, `useShell`, `useColorMode`, `useTheme`, `tokens`, `vRipple`, `useField`, `useFloating`, `useDismiss`, `useFocusTrap`, `useScrollLock`, the scales `spaces`, `controlSizes`, `containerSizes`, locales and the API of `@momo-framework/motion`. Design decisions are in [DESIGN.md](DESIGN.md).

## License

[AGPL-3.0-or-later](LICENSE).

---

<div align="center">
  <sub>© 2024 - 2026 Anidzen Labs. Innovation through simplicity.</sub><br/>
  <sub>Built by <a href="https://anidzen.com">anidzen.com</a> and <a href="https://vahe-sargsyan.com/">w33bvGL</a></sub>
</div>
