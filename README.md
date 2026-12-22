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
  <b>Vue components of Momo UI for web applications.</b><br/>
  Styled by the tokens of @momo-framework/themes, or unstyled with pass-through to any CSS.
</div>

<div align="center">
  🇬🇧 English · <a href="README.ru.md">🇷🇺 Русский</a> · <a href="README.hy.md">🇦🇲 Հայերեն</a>
</div>

---

## Table of contents

- [Features](#features)
- [Why](#why)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Components](#components)
- [Configuration](#configuration)
- [Skill for AI agents](#skill-for-ai-agents)
- [Development](#development)
- [Status](#status)
- [License](#license)

---

## Features

- 89 components, registered as `M<Name>`: `MButton`, `MDataTable`, `MField`
- Styled mode draws every component from tokens through `styles.css`
- `unstyled: true` keeps behaviour, ARIA and keyboard, and the app draws the
  look
- `pt` on every part takes attributes, a class string or a function of the
  state, in the plugin and per instance
- Every part carries `data-scope`, `data-part` and its state, such as
  `data-open` or `data-invalid`
- Keyboard and ARIA follow the WAI-ARIA patterns for listbox, menu, tabs,
  dialog and switch
- A dialog traps the focus, makes the page behind it `inert` and gives the
  focus back on close
- Dialogs, menus, popovers, tooltips and toasts open in the top layer of the
  browser, above any `z-index` of the app
- `virtual` on `DataTable`, `Select`, `Tree` and `Combobox` draws only the
  rows in view and 6 more on each side
- `Form` checks every `Field` before it sends and moves the focus to the
  first error
- Popups use fixed positioning with flipping, so `overflow: hidden` of a table
  does not cut a menu
- 23 presets of `@momo-framework/themes`, `material` by default
- `useTheme()` changes the preset, the colours or any token at runtime
- `ThemeScope` gives a part of the page its own preset and scheme
- Interface texts in English, Russian and Armenian, read through vue-i18n
  when the app has it
- RTL with `dir: 'rtl'`: logical properties, mirrored menus, phones and
  numbers stay left to right
- Overlays animate through `@momo-framework/motion` in the browser itself; GSAP
  loads only for a preset that needs it
- Defaults on three levels: a prop, the nearest `<MDefaults>`, the plugin
- Every control has one height per size, measured in Chromium by the tests
- Storybook with every component at
  [momo-framework.github.io/ui](https://momo-framework.github.io/ui/)

## Why

Most screens of an app are tables, forms and dialogs, in a CRM, an admin
panel, a booking page or a personal account alike, and those are the hardest
parts to get right: keyboard in a listbox, focus after a dialog closes, a menu clipped
by a scrolling table, a loading button that jumps. Wrapping a general kit
means fighting its styles for every client. Here behaviour and look are
separate layers. Behaviour and accessibility are the same in every app, the
look is tokens or the app's own CSS through `pt`.

## Requirements

- Vue 3.5 or newer, the only peer dependency
- A bundler that reads ESM and CSS imports, such as Vite
- Node 22.0 or newer where the server draws the pages. Development of the kit
  itself runs on Node 24, the version of CI
- Nuxt apps install [`@momo-framework/nuxt`](https://github.com/momo-framework/ui-nuxt)
  instead of the plugin below

## Quick start

```bash
pnpm add @momo-framework/ui
```

```ts
import MomoUI from '@momo-framework/ui/all'
import { carbon } from '@momo-framework/themes'
import '@momo-framework/ui/styles.css'
import '@momo-framework/ui/conversation.css'

app.use(MomoUI, {
  preset: carbon,
  theme: { primary: 'teal', surface: 'stone', density: 'compact' },
  locale: 'ru',
})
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

`@momo-framework/ui/all` registers every component as `M<Name>`. An app that
draws a few of them takes the plugin of the root, 10.1 KB gzip, and imports
components by name:

```ts
import MomoUI, { Button, Dialog } from '@momo-framework/ui'
```

The other entries:

- **`@momo-framework/ui/conversation`.** `Message`, `MessageGroup`,
  `ConversationItem`, `DateDivider`, with their own `conversation.css`
- **`@momo-framework/ui/dates`, `/times`, `/rules`.** Dates, times and form
  rules without Vue, for a server too
- **`@momo-framework/ui/vitals`.** Measures how fast the app answers a click
  or a key at the visitors, without the values of fields
- **`@momo-framework/ui/catalog`.** The list of components for a build tool

Unstyled, with any CSS framework:

```ts
app.use(MomoUI, {
  unstyled: true,
  pt: {
    button: { root: ({ state }) => ['inline-flex h-9 items-center rounded px-3', state.variant === 'solid' && 'bg-teal-700 text-white'] },
  },
})
```

## Components

- **Actions.** `Actions`, `Button`, `ButtonGroup`, `ToggleButton`, `Menu`,
  `SegmentedControl`, `CommandPalette`, `FullscreenButton`
- **Forms.** `Field`, `Input`, `Textarea`, `PasswordInput`, `Select`,
  `Combobox`, `TagsInput`, `Checkbox`, `RadioGroup`, `Switch`, `NumberInput`,
  `Slider`, `PinInput`, `Rating`, `ColorPicker`, `FileUpload`
- **Dates and time.** `Calendar`, `DatePicker`, `TimePicker`,
  `TimeRangePicker`, `Clock`
- **Data.** `DataTable`, `SelectionBar`, `Pagination`, `List`, `Tree`,
  `DescriptionList`, `Timeline`, `Stat`, `Stepper`, `Tabs`, `Accordion`,
  `Collapsible`
- **Messages.** `Message`, `MessageGroup`, `ConversationItem`, `DateDivider`
- **Feedback.** `Alert`, `ToastViewport`, `ConfirmDialog`, `Progress`,
  `Spinner`, `Skeleton`, `EmptyState`, `Badge`, `Tag`, `Kbd`
- **App frame.** `AppShell`, `NavList`, `NavigationSwitcher`, `Breadcrumbs`,
  `LocaleSwitcher`, `ThemeSwitcher`
- **Layout.** `Stack`, `Grid`, `Container`, `Split`, `Spacer`, `Divider`,
  `AspectRatio`, `ScrollArea`, `VisuallyHidden`
- **Surfaces and overlays.** `Card`, `Panel`, `Dialog`, `Popover`, `Tooltip`,
  `Carousel`, `Avatar`, `Icon`
- **Context.** `Defaults`, `ThemeScope`, `Motion`, `MotionGroup`

Props, slots and parts of each one are in Storybook and in the skill below.
Components with a large library of their own live in separate packages, each
with its own Storybook:
[`@momo-framework/phone`](https://github.com/momo-framework/ui-phone) for
`PhoneInput`,
[`@momo-framework/media`](https://github.com/momo-framework/ui-media) for
`ImageField` and `ImageEditor`,
[`@momo-framework/maps`](https://github.com/momo-framework/ui-maps) for `Map`
and `LocationInput`,
[`@momo-framework/charts`](https://github.com/momo-framework/ui-charts) for
charts and
[`@momo-framework/qrcode`](https://github.com/momo-framework/ui-qrcode) for
`QrCode`.

## Configuration

Options of `app.use(MomoUI, options)`:

- **`preset`, `theme`.** The preset of `@momo-framework/themes` and its
  primary, surface, density, ripple and field variant
- **`unstyled`, `pt`, `ptOptions`.** No kit styles, and the pass-through per
  part
- **`locale`, `i18n`, `messages`.** The language, a vue-i18n instance or
  `false` for the built-in translator, and your own words
- **`timeZone`.** The zone of today in `Calendar`, such as `Asia/Yerevan`, so
  the server and the browser mark one day
- **`dir`.** `ltr` or `rtl`
- **`colorMode`.** An outside source of the light or dark scheme, such as a
  cookie in Nuxt
- **`defaults`.** Props per component, such as
  `{ Button: { variant: 'outline' } }`
- **`motion`.** A preset per overlay, or `false` for CSS transitions. Presets
  such as `pop` and the directive `v-reveal` need `gsap` in the app and
  `engine: gsapEngine()` from `@momo-framework/motion/gsap`
- **`reset`.** `false` turns off the kit reset in the layer `momo.reset`
- **`icons`.** Icon collections beyond the 39 built-in Lucide icons, such as
  `@iconify-json/lucide`. `fallbackToApi: true` loads an unknown name from
  the Iconify API, off by default
- **`prefix`.** Only in `@momo-framework/ui/all`: the prefix of components,
  `M` by default

An app that draws a few components takes the styles of those components only.
`Button` with its spinner is 3.5 KB gzip, the whole `styles.css` is 22.6 KB:

```ts
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { momoStyles } from '@momo-framework/ui/styles'

export default defineConfig({
  plugins: [vue(), momoStyles({ components: ['Button', 'Dialog'] })],
})
```

Import `virtual:momo-ui/styles.css` instead of `@momo-framework/ui/styles.css`.
Components inside the named ones come along, and the order of the names does
not change the result. Outside Vite `stylesFor(['Button'])` returns the text.

## Skill for AI agents

The package ships the skill `momo-ui` for Claude Code, Codex, Cursor and other
agents that read the [Agent Skills](https://agentskills.io/specification)
format: the rules of the kit, the layout and form patterns, and a page per
component with its props, events, slots, parts and types. The installer also
copies the skills of `@momo-framework/phone`, `charts`, `maps`, `media`,
`qrcode` and `motion` when they are installed.

```bash
pnpm exec momo-ui-skills            # copies the skill of every @momo-framework package to .claude/skills
pnpm exec momo-ui-skills --agents   # also to .agents/skills
pnpm exec momo-ui-skills --force    # replaces files you changed, a copy goes to .momo-ui-skills
pnpm exec momo-ui-skills --list     # prints the skills it would copy
pnpm exec momo-ui-skills build      # in a package: builds skills/<skill> into dist/skills/<skill>
```

Run it again after an update. The skill sits in the npm tarball at
`dist/skills/momo-ui`, so `npx skills-npm` finds it too. The API part of each
page is generated from the code at build time. The note of a component is
written by hand next to it, in `src/components/<Name>.md`, and the build stops
when a component has no note. The rules for every package are in
[SKILLS-STYLE.md](https://gitlab.com/anidzen/design-assets/-/raw/main/SKILLS-STYLE.md).

## Development

```bash
pnpm install
pnpm exec playwright install chromium firefox webkit
pnpm run lint
pnpm run typecheck
pnpm run types
pnpm run size
pnpm run test
pnpm run visual
pnpm run engines
pnpm run storybook
pnpm run build
pnpm run integration
pnpm run bench:ssr
pnpm run bench:browser
```

`pnpm run test` runs unit tests in happy-dom and every story in Chromium with
axe, then fails below 100% coverage of lines, branches and functions.
`pnpm run visual` compares 12 screenshots of `material`, `carbon` and
`fluent`, light and dark, and a screenshot of each of the 255 stories in
`material`, light and dark, with `test/visual/__screenshots__`. A story leaves
the screenshots with `parameters: { visual: false }`. `pnpm run engines` checks scroll bars, tables,
floating layers and theme scopes in Firefox and WebKit. CI runs `lint`,
`typecheck`, `types`, `size`, `test`, `visual` and `engines` on every pull
request and push to `main`. The workflow Visual references draws the screenshots again in CI
after a planned change of the look.

`pnpm run types` also compares the public surface with `api.txt`: entries,
props, events, slots, parts and tokens. `pnpm run api` writes the file again.

`pnpm run integration` takes the ten packages of Momo UI at the commits named
in `integration/repos.json`, packs them and builds an app on Vue and one on
Nuxt from the archives: from npm to the new versions, back, and on Vue also with
the oldest kit the extensions accept. `--source ..` takes the commits from
folders next to this one, `node integration/pin.mjs ..` writes their commits
into the file.

`pnpm run bench:ssr` measures the render on the server, `--compare <file>`
compares it with an earlier run. `pnpm run bench:browser` writes to `.bench`
which files a page loads and when, the time to answer a click and a key on a
slowed processor, a scroll through 100,000 records and the memory after 100
openings of a dialog, a chart, a map and the image editor. The results of the
versions are in `bench/results`.

## Status

0.22, maintained. Changes by version are in [CHANGELOG.md](CHANGELOG.md).
Public API: the plugin and
its options, the components with their props, slots and `pt` parts, and the
exports of the entries in `package.json`. Design decisions are in [DESIGN.md](DESIGN.md).

## License

[AGPL-3.0-or-later](LICENSE).

---

<div align="center">
  <sub>© 2024 - 2026 Anidzen Labs. Innovation through simplicity.</sub><br/>
  <sub>Built by <a href="https://vahe-sargsyan.com/">w33bvGL</a></sub>
</div>
