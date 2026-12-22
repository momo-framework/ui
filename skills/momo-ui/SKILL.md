---
name: momo-ui
description: Vue 3 and Nuxt UI kit @momo-framework/ui (components with the M prefix, MButton, MDataTable, MField, MDialog, MStack). Use for any screen, form, table, dialog, layout, theme or token work in a project where @momo-framework/ui or @momo-framework/nuxt is installed, before writing a component or any CSS. Lists every component with its props, events, slots and parts.
---

# @momo-framework/ui

Vue 3 components for web applications, drawn from the tokens of `@momo-framework/themes`. `@momo-framework/nuxt` and the plugin of `@momo-framework/ui/all` register every component as `M<Name>`: `MButton`, `MDataTable`. With the plugin of the root, import each one by name: `import { Button } from '@momo-framework/ui'`.

## Rules

1. **No CSS of your own for layout or look.** Spacing, columns and alignment come from `MStack`, `MGrid`, `MSplit`, `MContainer`. Surfaces from `MPanel` and `MCard`. Before adding a class or `<style>`, look for a prop, a token or a part.
2. **Gaps and paddings come from the space scale only**: `none`, `xxs`, `xs`, `sm`, `md`, `lg`, `xl`, `xxl`. No `px` or `rem` in a template.
3. **Every control sits in `MField`.** The field gives the label, the hint and the error and wires them to the control by id. Do not put a label, an `aria-describedby` or an error text next to a control by hand.
4. **Colours come from `tone`** (`primary`, `neutral`, `positive`, `warning`, `negative`, `info`) or from tokens (`var(--m-…)`). Never a hex value.
5. **Icons are names**: `<MIcon name="lucide:trash-2" />`. The kit carries only the 39 Lucide icons it draws itself. Any other name needs its collection in `icons.collections`, for example `lucide` from `@iconify-json/lucide`, or the icon stays empty and Vue warns in development. Buttons take icons in the `leading` and `trailing` slots. A button with an icon only gets `square` and an `aria-label`.
6. **Texts of the kit translate themselves** (en, ru, hy). Do not pass your own "Close", "Loading", "Select all" texts unless they mean something else.
7. **Read the component file before using a component you have not used in this task**: `references/components/<Name>.md` next to this file. It lists the real props, events, slots and parts. Do not guess props. The same for functions: `references/functions/<name>.md` has the real signature.

## Setup

Nuxt (the usual case):

```ts
export default defineNuxtConfig({
  modules: ['@momo-framework/nuxt'],
  momoUI: { preset: 'material', theme: { primary: 'teal' } },
})
```

Components, `useToast`, `useConfirm`, `useTheme`, `useShell`, `useField` and `momoTokens` (the `tokens` of the kit) are auto-imported. `useColorMode` in Nuxt is the one of `@nuxtjs/color-mode`. Anything else is imported from its entry:

| Entry | What it holds |
| --- | --- |
| `@momo-framework/ui` | the plugin without components, components by name, composables |
| `@momo-framework/ui/all` | the plugin that registers every component, option `prefix` |
| `@momo-framework/ui/conversation` | `Message`, `MessageGroup`, `ConversationItem`, `DateDivider`; styles in `conversation.css` |
| `@momo-framework/ui/dates`, `/times`, `/rules` | functions without Vue, also for a server |
| `@momo-framework/ui/vitals` | how fast an app answers a click in the hands of its visitors |
| `@momo-framework/motion` | `Motion`, `MotionGroup`, `v-reveal`, `pageTransition` |

Vue without Nuxt:

```ts
import MomoUI from '@momo-framework/ui/all'
import '@momo-framework/ui/styles.css'
import '@momo-framework/ui/conversation.css'

createApp(App).use(MomoUI, { preset: carbon, theme: { primary: 'teal' }, i18n })
```

Plugin options: `preset`, `theme`, `dir`, `unstyled`, `pt`, `locale`, `i18n`, `messages`, `timeZone`, `colorMode`, `motion`, `defaults`, `reset`, `icons`; `prefix` (default `M`) in `/all`.

## Screen layout

```vue
<MContainer>
  <MStack gap="lg">
    <MGrid min="11rem" gap="md">
      <MCard><MStat label="Calls today" :value="42" /></MCard>
    </MGrid>
    <MPanel title="Missed calls">
      <MDataTable :rows="calls" :columns="columns" row-key="id" clickable @row-click="open" />
    </MPanel>
  </MStack>
</MContainer>
```

- Vertical rhythm: `MStack gap="lg"` between sections, `gap="md"` inside a section, `gap="xs"` inside a group.
- A row of buttons: `<MStack direction="row" gap="xs" justify="end">`.
- Cards that wrap: `<MGrid min="14rem" gap="md">`. Fixed columns: `<MGrid :columns="3">`.
- Content with a side column: `<MSplit side="end" aside-width="20rem">` with the `aside` slot.

## Forms

```vue
<MField label="Phone" hint="With the code of the country" :error="errors.phone" required>
  <MInput v-model="form.phone" type="tel" placeholder="+374 91 000000" />
</MField>
```

- Checked forms: `<MForm :values="visit" @submit="send">` around `<MField name="phone" :rules="[rules.pattern(/^\+?[\d\s()-]{8,}$/, 'Write the phone with the code')]" required>`. The field reads `visit.phone` by its `name`; `rules.email`, `rules.minLength`, `rules.maxLength`, `rules.min`, `rules.max` build the rest. `rules` comes from `@momo-framework/ui/rules`.
- Lay fields out with `MStack gap="md"`, and two in a row with `MGrid min="12rem" gap="md"`.
- A switch or checkbox carries its own text in the default slot; the `MField` around it gives only the hint.
- Choice: `MSelect` up to a few hundred options, `MCombobox` when the server suggests, `MRadioGroup` for two to five options that should all be seen, `MSegmentedControl` for a mode.
- Dates are ISO strings (`2026-11-17`): `MDatePicker`, `MCalendar`.
- Times are minutes of the day (`570` is 09:30): `MTimePicker`, `MTimeRangePicker` for a start and an end, `MClock` for a dial that stays open. Never a `MSelect` of half hours.

## Overlays and feedback

- `MDialog v-model:open` with `#footer` for the buttons. `position="end"` turns it into a side sheet, for filters or a record.
- Confirmation of a destructive action: `const confirm = useConfirm()` in setup, then `if (await confirm({ title, description, tone: 'negative' }))`, not a hand-made dialog.
- Result of an action: `useToast().success(title)`, `.error(title, { description })`, `.info`, `.warning`. A task that takes time: `.promise(task, { loading, success, error })`.
- `MToastViewport` and `MConfirmDialog` are placed once, in the app root; without them toasts and confirmations do not show.
- An inline message on the page: `MAlert`. An empty list: `MEmptyState` with an icon.
- A hint on a control: `MTooltip text="…"` around it. A field explains itself through `MField hint`, not a tooltip.

## Tables

`MDataTable` takes `rows`, `columns` (`{ key, label, width?, align?, sortable?, format? }`) and `row-key`. Cells are drawn by `#cell-<key>="{ row }"`, headers by `#header-<key>`. Actions in a cell go in `<MStack direction="row" gap="xxs" justify="end" @click.stop>`. Order the user picks by hand: `reorderable` and `@reorder="keys => save(keys)"`. Server sort: `sorting="server"` and `v-model:sort`. Paging: `MPagination` under the table.

## Look and theme

- `variant` and `tone` on buttons, badges and tags. One `solid` primary button per area; the rest `soft`, `outline` or `ghost`.
- Tokens are CSS variables `--m-*` (`--m-space-md`, `--m-text-muted`, `--m-primary-solid`). Change a token for one instance through `:style="momoTokens('switch', { trackChecked: '{warning.solid}' })"` (`tokens` outside Nuxt).
- `useTheme()` switches the preset, the colours, the density at runtime. `MThemeScope` gives part of the page its own theme.
- Pass-through: `pt` on an instance or globally in the plugin reaches any part (`{ root: 'my-class', cell: { 'data-x': 1 } }`). Every part has `data-scope` and `data-part` and its state (`data-open`, `data-selected`, `data-invalid`) for CSS and tests.
- `unstyled` keeps the behaviour, ARIA and keyboard and drops the look.
- Defaults for a subtree: `<MDefaults :values="{ Button: { size: 'sm' } }">`; for the app: `defaults` in the plugin.

## Motion

Overlays animate through `@momo-framework/motion` with the Web Animations API; `pop`, `bounce`, `elastic`, `drop`, `flip-x`, `flip-y`, `swing`, `tilt`, `skew` and `v-reveal` need `gsap` in the app and `motion: { engine: gsapEngine() }` with `gsapEngine` from `@momo-framework/motion/gsap`. `MMotion`, `MMotionGroup` and `v-reveal` come from there. Smooth scroll needs `lenis` in the app: `motion: { smooth: smoothScroll() }` with `smoothScroll` and `useSmoothScroll` from `@momo-framework/motion/smooth`. `motion: false` in the plugin falls back to CSS transitions; reduced motion is respected.

## Mistakes to avoid

| Instead of | Do |
| --- | --- |
| `<div style="display:flex; gap:8px">` | `<MStack direction="row" gap="xs">` |
| `<label>` and `<p class="error">` around `MInput` | `MField label error` |
| `<button class="btn">` | `MButton` with `variant` and `tone` |
| A hand-made modal with a backdrop | `MDialog` |
| `window.confirm()` | `useConfirm()` |
| `<MEmptyState>` without an icon | the `icon` slot with `MIcon` |
| A spinner in an empty table while loading | `MDataTable :loading` draws skeleton rows |
| `@click` on a row that also has buttons | `clickable @row-click`; buttons in cells stop the row click |
| Up and down arrow buttons to order rows | `MDataTable reorderable @reorder` |

## Components

Each row links to the file with the full API and the notes of the component.

{{components}}

## Functions

Composables, the directive and helpers. Each row links to the signature and the notes. The lower ones (`usePart`, `useDefaults`, `useFloating`, …) are for components built on top of the kit.

{{functions}}
