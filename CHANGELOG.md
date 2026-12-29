# Changelog

All notable changes to this project are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.22.12] - 2026-12-29

### Fixed

- `PasswordInput` no longer throws `getModifierState is not a function` when a browser fills the password in.

## [0.22.11] - 2026-12-27

### Fixed

- On a phone `Select`, `DatePicker`, `DateRangePicker`, `TimePicker` and `TimeRangePicker` open as a window in the middle of the screen, the way a native list does. The page is dimmed, and the window stays above the keyboard. `Select` shows the name of its field and a close button there.
- `Select` with `searchable` no longer opens the keyboard by itself on a touch screen. It appears when the search box is tapped.
- The list of `Combobox` fits between its field and the keyboard of a phone.

## [0.22.10] - 2026-12-27

### Fixed

- The zone of `FileUpload` shows its border in every preset. A preset with filled inputs has no border on them, and the zone had none either.
- `FileUpload` is compact on a phone: the icon stands beside the text, not above it.

## [0.22.9] - 2026-12-27

### Fixed

- `Combobox` with `source` no longer says "Nothing found" under the options it has found. It looked at the empty `options` prop instead of the answer of the source.

## [0.22.8] - 2026-12-27

### Fixed

- `Combobox` clears its text when the form sets its value back to `null`. The old label stayed in the field, and the next search was glued to it.
- `TimePicker`, `TimeRangePicker`, `DatePicker` and `DateRangePicker` fit a phone. Their panel opens as a sheet at the bottom of the screen, full width, with the page dimmed. It stands above the keyboard and the bars of the browser. A tap outside only closes it.

### Added

- `sheet` of `Popover` docks the panel to the bottom of a phone.

## [0.22.7] - 2026-12-27

### Fixed

- The title and the close button of `Dialog` stand in the middle of its header. The header had twice as much space above as below, and the title sat lower than the button.

## [0.22.6] - 2026-12-26

### Fixed

- The drawer of `AppShell` on a phone is as tall as the screen again. It shrank to its padding, and the links were cut off.

## [0.22.5] - 2026-12-26

### Fixed

- `Dialog` is never wider than the screen. Before, a wide row inside pushed the panel past the edge of a phone, and the close button and the footer were out of reach.

## [0.22.4] - 2026-12-26

### Fixed

- The rules of the reset for the root element work. They stood on `html` inside `@scope (:root)`, which looks for `html` inside the root and finds nothing. Phones no longer paint a blue box over a pressed link, text keeps its size when a phone is turned, and the bar of the page has the colors of the theme.
- `prefers-reduced-motion: reduce` also stops smooth scrolling set on the root element.
- An iPhone no longer zooms the page when a field takes the focus: on iOS the text of every field is at least 16 pixels.
- A hover no longer stays on a control after a tap. Every `:hover` of the kit stands inside `@media (hover: hover)`, and a test keeps it there.
- A long press on a button no longer selects its label in Safari, and a double tap on a control no longer zooms the page.
- Native date and time fields keep their height when empty in Safari, the search field has no inner indent there, and Firefox adds no red shadow to an invalid field.
- Toasts, a dialog at the side and the floating sidebar of `AppShell` keep clear of the notch and of the home indicator on a page with `viewport-fit=cover`.
- A long word in a heading, a paragraph or a list item no longer makes a grid or flex column wider than the screen.

### Removed

- `hanging-punctuation` and `text-size-adjust: none` of the reset. They never took effect. The first would cut an opening quote at the edge of a field in Safari, the second is now `100%`.

### Added

- A pressed link outside the components fades to 0.6. An application changes it with `a:active` in its own styles.

## [0.22.3] - 2026-12-25

### Fixed

- The sidebar and the aside of `AppShell`, a `Panel` that fills a `Container` and a `Panel` in the aside draw the bar of the kit over their content, as `ScrollArea` does. Before, the native bar took room and the content moved when a list grew.
- `Textarea` keeps the width of its text when its bar appears: the bar stands in the padding of the field.

## [0.22.2] - 2026-12-23

### Changed

- The footer of `CommandPalette` with the keys is as high as a large control and gives the keys room. Before, they were squeezed against its edges.

## [0.22.1] - 2026-12-23

### Fixed

- A list, a menu and every other popup leaves where it stood. Before, it jumped to the corner of the screen on closing, or slid and stretched after its field when the choice moved, widened, hid or removed that field. A closing popup is now pinned to its last place and gives the anchor name back at once.
- `Select`, `Menu`, `Popover` and `HoverCard` give the focus back without scrolling the page to their field.

### Changed

- The chosen option of `Select` and `Combobox` has a background and a check of the primary color, and the option reached by the keyboard has the focus ring, so the two are told apart. The ring is `data-keyed` on the `option` part.

## [0.22.0] - 2026-12-22

### Moving from 0.21

| 0.21 | 0.22 |
| --- | --- |
| `import MomoUI from '@momo-framework/ui'` registers every component | the same from `@momo-framework/ui/all`; the root plugin registers none, components are imported by name |
| `prefix` of the plugin | `prefix` of the plugin of `@momo-framework/ui/all` |
| `components: false` of the plugin | the plugin of `@momo-framework/ui` |
| `components`, `ComponentName` from the root | `@momo-framework/ui/all` |
| `Message`, `MessageGroup`, `ConversationItem`, `DateDivider` from the root and in `styles.css` | `@momo-framework/ui/conversation` and `@momo-framework/ui/conversation.css` |
| `Motion`, `MotionGroup`, `useMotion`, `motionTransition`, `pageTransition`, `defineMotionPreset`, `v-reveal` and the rest of motion from the root | `@momo-framework/motion` |
| `useGsap` from the root | `@momo-framework/motion/gsap` |
| `useSmoothScroll`, `startSmoothScroll`, `stopSmoothScroll` from the root, `motion: { smooth: true }` | `@momo-framework/motion/smooth`, `motion: { smooth: smoothScroll() }`, and the app installs `lenis` |
| presets on GSAP (`pop`, `bounce`, `elastic`, `flip-x` and others) and `v-reveal` work at once | the app installs `gsap` and passes `motion: { engine: gsapEngine() }` from `@momo-framework/motion/gsap` |
| `addDays`, `addMonths`, `firstDayOf`, `formatNumeric`, `fromIso`, `parseDate`, `today`, `toIso`, `IsoDate` from the root | `@momo-framework/ui/dates` |
| `formatDuration`, `formatTime`, `hourCycleOf`, `parseDuration`, `parseTime`, `DayMinute`, `HourCycle` from the root | `@momo-framework/ui/times` |
| `rules`, `Rule` from the root | `@momo-framework/ui/rules` |
| `registerMessages(code, words)` | `messages: { [code]: words }` of the plugin |
| `@momo-framework/ui/components/DataTable.drag`, `Glyph` and other inner files | closed; `@momo-framework/ui/components/<Name>` opens the 89 public components |
| any key in `defaults` and `pt` | only the names of the kit: `defaults: { Buton: … }` and `pt: { button: { cell: … } }` are errors of TypeScript. A component of your own joins through `interface DefaultProps` and `interface PartNames` in `declare module '@momo-framework/ui'` |
| `v-model` of `Select` and `Accordion` typed as one value or a list | the type follows `multiple`: a list with it, one value without it, both when `multiple` is a variable |
| `import type { SelectOption } from '@momo-framework/ui/components/Select'` | the same type from `@momo-framework/ui` |

### Changed

- The plugin of the root sets the kit up and registers no components, so a page with a few of them does not carry the table and the calendar: the plugin alone is 10.1 KB gzip, the full install 93 KB.
- An app without presets on GSAP installs neither GSAP nor Lenis.
- `@momo-framework/ui/dates`, `/times` and `/rules` run in Node without Vue: `parseDate` alone is 0.9 KB gzip.
- Toasts, the confirm dialog, the scheme, the language and the theme belong to one app. Two apps on a page do not see each other, and two requests on a server do not share a preset or a language. A call outside of a component reaches the app installed last.
- An app that is unmounted stops its timers, answers its open question with `false` and gives `lang`, `dir`, the preset and the tokens of the page back.
- `withViewTransition` returns a promise.
- Sizes in `FileUpload` count 1,000 bytes in a kilobyte and follow the language: `2,5 МБ`, `2.5 MB`. `formatBytes(bytes, locale)` is public.
- Dialogs, menus, tooltips, toasts and the other overlays are played by the browser through the Web Animations API. A page that opens them makes no request for GSAP, and the first one is animated too.
- `speed`, `reducedMotion` and `presets` of `motion` belong to the app they are given to.
- `ThemeScope` without a `scheme` writes only the tokens that differ from the theme around it: 20 blocks with `density="compact"` take 21.8 KB of HTML from the server, 0.7 KB with gzip.

### Added

- `Actions`: buttons from the items of a menu. The ones without room move into "More actions", with the same words and handlers. It works in `Toolbar`, `ButtonGroup` and a row of `Stack`.
- `Select` and `Combobox` take records of the app: `value-key="code" label-key="name"`. The model keeps the type of the code, the slots get the record.
- `v-model:values` of `Form` and `field('email')` in its slot bind a control by the name of the field, written once and checked by TypeScript. The form gives a new object and never writes into yours.
- `useSubmit()`: one request at a time, the words of a failure and a retry.
- `useUploads()`: a queue of files with progress, a cancel and a retry for each one. The app decides how a file is sent.
- The choice of a whole result of the server: `v-model:except` of `DataTable`, `total` and `@all` of `SelectionBar`, and `useSelection()` that counts. A row unchecked after "Select all 1240" stays unchecked on the other pages.
- `defineColumns<Row>()` checks the keys of the columns against the row and types `value` in `format`.
- `defineDefaults()` and typed `defaults` and `pt`: the editor lists the components, their props and their parts.
- `icon` and `trailing-icon` of `Button`. Without a text the button is square, and the kit warns when it has no `aria-label`.
- `v-model:range` of `DateRangePicker` and `TimeRangePicker`: both ends in one object that changes once per choice.
- The fifth argument of `useDraft` keeps the message of a control quiet while its text is still being typed; `Form` refuses the submit all the same.
- `useToast().promise(task, { loading, success, error })` shows one card that waits and then tells the result.
- `useConfirm({ busy: 'queue' })` keeps the next question waiting while one is open.
- `timeZone` of the plugin and `today` of `Calendar`: the server and the browser mark the same day.
- `messages` of the plugin: your own words for a language, or a language of your own. Missing words come from the kit.
- Regional languages: `ru-RU` reads the Russian words, also with vue-i18n. A language added to vue-i18n later gets the words of the kit too.
- `@momo-framework/ui/catalog` lists every component with its name, entry and group.
- `decorative` of `Spinner` hides it from screen readers when a text next to it says the same.
- `momo-ui-skills --force` replaces skill files changed by hand and keeps a copy in `.momo-ui-skills`.
- `momo-ui-icons` draws the icons named in `src/icons.json` into `src/icons.ts`, so a package ships only the glyphs it uses. `--check` finds a file that no longer matches.
- `@momo-framework/ui/vitals`: `watchInteractions()` measures INP at the visitors by version, route, device and kind of interaction, and names the part of the kit that was touched. No text and no value of a field is sent. `compareInteractions()` gives p75 of two releases and says when there are too few visits.

### Fixed

- `useConfirm({ busy: 'queue' })` keeps the order of questions: one asked right after an answer no longer passes those that wait.
- `Actions` counts the room again when `size` changes, before that buttons could leave the bar.
- `FileUpload` with a spare comma in `accept` no longer takes files of an unknown type.
- `ScrollArea` and every list with its own scroll bars keep the bars at the edge in Safari on a right-to-left page. The bars went away with the content on a sideways scroll and made the content wider.
- The server renders a `DataTable` of 10,000 rows in 150 ms instead of 198 ms, and 1,000 rows in 11 ms instead of 15 ms.
- `AppShell` with `header="full"` gives the page its whole width below the `breakpoint`. The content used to stand in a narrow column at the end of the window.
- `virtual` lists measure each row by its key. A table with notes of one line and of ten reaches its last row, and the rows in view stay in place on the way back. The height used to be one average for all.
- A `DataTable` that scrolls only down can be reached and scrolled from the keyboard.
- A `DataTable` drawn by the server keeps its columns when the page wakes up in a frame of 591.6 px. The width was rounded, so a column came and went.
- `Combobox` tells screen readers that nothing is found, that the search failed or that the query is too short. These words were only on the screen.
- The chosen stars of `Rating` are filled, not only coloured, and on a touch screen a score that was reset no longer keeps the stars of the last tap.
- `SegmentedControl` stays inside a phone of 320 px with long labels: they end with an ellipsis.
- `NumberInput` with a `format` written in the template keeps a wrong text until it is corrected. Any redraw of the page used to put the last good number back and let the form through.
- `aria-label` of a `Select` inside a `Field` names the list. The label of the field used to take its place.
- `MessageKey` and `Messages` keep their names of keys in an app with `skipLibCheck: false`: the published types pointed to a file that is not in the package. CI reads every entry and every component with TypeScript in the modes Bundler and NodeNext.
- A toast stays while the focus is inside, also after the pointer has left it.
- No ripple in an app with `motion: false` and with reduced motion in the system.
- A language written with its script gets the right direction: `az-Arab` is right to left, `ar-Latn` is left to right.
- A limit lowered from 1,000 toasts to 3 closes the extra ones in one pass.
- `momo-ui-skills` checks every skill, name and changed file before it writes, and puts the previous skills back when a copy fails. It used to delete the folder of a skill with the changes in it.
- An own preset given in `motion.presets` can be named in `motion.overlays` of the same install.
- A button removed while it is pressed takes its ripple and the listeners of the window with it, and a ripple ends only with the pointer that started it.
- The bar of a scroll area shorter than 48 px has a thumb smaller than its track, so it can be dragged.

## [0.21.0] - 2026-12-22

### Added

- Overlay scroll bars: `ScrollArea`, `Dialog`, `DataTable`, `Tree`, `Menu`, `Select`, `Combobox` and `CommandPalette` draw the bar over the content, so the width of the content is the same with an overflow and without. The scrolling stays native. `ScrollArea` takes `type` (`hover`, `scroll`, `always`), the token `--m-scrollbar-inset` sets the gap around the thumb.
- `min` and `grow` of a `DataTable` column: the free width goes to the columns that grow, by their shares.
- `validity` event of `NumberInput`, `TimePicker`, `TimeRangePicker` and `DurationInput`. A text they cannot read is an error of the `Field` around them, and `Form` does not submit until it is corrected. A reset of the form puts the last value back into the text. `useField` contexts of an app may take the same drafts through `draft`.
- Messages `out_of_range` and `number_format` in English, Russian and Armenian.
- `source(query, signal)` of `Combobox` loads the options itself: a late answer is dropped, closing or unmounting aborts the wait, a failure shows "Search failed" with Try again.
- `strict` of `Combobox`, on by default: the value is cleared once the text no longer matches the chosen label.
- `filtering` of `Select` and `CommandPalette` (`local` or `server`).
- `virtual` of `CommandPalette` draws only the commands in view; PageUp and PageDown move by ten.
- `lazy` nodes and `load(node, signal)` of `Tree`, with a wait row, an error row and Try again.
- `id` of `NavItem` and `MenuItem` keeps the open section, the focus and the open submenu while items change.
- `href` and `to` of `Card` put a stretched link on its title.
- Keyboard for the chips of `Select`: the left arrow walks them, Delete or Backspace removes the current one, a live region names it.
- A press on the grip of a reorderable `DataTable` picks a row, a press on another grip puts it there; Escape cancels.
- `useDraft` and `useEmptyWhen` are public, with notes.
- Messages `range_reversed`, `carousel`, `slide_kind`, `row_picked`, `retry`, `search_failed`, `load_failed`, `chip_current`, `chip_removed` and `chips_hint` in English, Russian and Armenian.
- `@momo-framework/ui/styles`: `momoStyles({ components: ['Button'] })` for Vite and `stylesFor(['Button'])` give the styles of the named components and of those inside them. Button with its spinner is 3.5 KB gzip, `styles.css` is 23.2 KB.

### Changed

- `ThemeScope` inside a `ThemeScope` starts from the theme of the outer one and keeps its scheme and direction. It used to start from the theme of the app.
- `css.prefix` of the plugin is gone from the types, and a value other than `m` throws: the styles read `--m-*`, so any other prefix left the kit without colours. `toCss()` of the themes package still takes a prefix for a stylesheet of your own.
- With `reset: false` the accent, the caret and the selection of the page keep their colours; the kit sets them only on its own elements.
- `scrollbar` of `ScrollArea` is `overlay` by default; `scrollbar="thin"` brings the thin native bar back.
- The content of `HoverCard` is mounted only while the card is open: a page with 500 closed cards holds none of their content.
- The fade of a theme or language change takes `--m-motion-normal` (200 ms in Material) instead of `--m-motion-slow`.
- `Select` and `CommandPalette` filter by themselves while a `search` listener is bound; pass `filtering="server"` for the old behaviour. Local search ignores case and accents.
- `Field` keeps an error given by the app until the value changes, `false` of a checkbox counts as an answer and the hint stays in `aria-describedby`.
- A click on a disabled branch of `Tree` opens it without selecting it, the same as the arrows and `*`.
- Clickable rows of `DataTable` have one Tab stop and move with the arrow keys; cells with `role="button"`, editable text or `data-row-click="ignore"` keep their clicks.
- `Calendar` builds four label formatters per month instead of 57 and moves the mark of today at midnight.

### Fixed

- The colours of a `ThemeScope` are right in the HTML from the server. The quotes in its styles were escaped, so the browser skipped the rules until the page woke up.
- `Select` and `Combobox` with a long list no longer show an empty popup after `End` is pressed while the popup is still opening.
- A component in a slot of another keeps its look. Rules such as `.m-table [data-part='toggle']` reached parts of a `Tree` in a cell; every rule now names the component that owns the part, and the specificity is the same.
- Popups of `Select`, `Combobox`, `Menu`, `Popover`, `HoverCard`, `Tooltip` and `Dialog` in a `ThemeScope` keep its colours, density, scheme and direction after they move to `body`.
- `ScrollArea` with `unstyled` takes no scrollbar class.
- `DataTable` drawn by the server hides the columns with a `priority` by container queries before the first paint, so the columns do not jump when the page wakes up.
- A long link in a cell of `DataTable` ends with an ellipsis instead of running under the next column. Sortable headers end with an ellipsis too, and a cut cell or header shows its whole text in `title`.
- `Tooltip` and `HoverCard` open on the focus of the keyboard only: the focus a closed menu gives back to its button no longer leaves a tooltip on the screen.
- `Tooltip` and `HoverCard` add and remove only their own id in `aria-describedby`; the hint and the error of a field stay.
- `HoverCard` stays open while the focus is in it, whichever way the pointer goes, and does not open again after Escape until the next hover or focus.
- `parseTime` reads a whole text only: `abc9xyz30`, `-9:20` and `9:20 am pm` are no longer times.
- `TimeRangePicker` keeps 24:00 at the end after a blur in the 12-hour cycle, and leaves the end empty when the moved one is `unavailable`. It is invalid when an end falls out of changed limits.
- `parseDuration` answers `null` to a length above `Number.MAX_SAFE_INTEGER` instead of `Infinity`.
- A `step` of zero, below zero or `NaN` no longer turns a time or a length into `NaN`: such a step counts as 5.
- `NumberInput` reads decimals only: `0x10`, `0b10`, `1e5` and `1e999` keep the last value, stay in the field and mark it invalid instead of sending 16, 2, 100000 or `Infinity`. It reads back its own currency, percent and groups.
- `DatePicker` and `DateRangePicker` report a text they cannot read or a day out of limits to the `Field`, so `Form` does not submit it. The wrong end of a range takes the focus.
- `NumberInput` keeps the scale of percents, reads groups the way the locale writes them and stays inside the limits after rounding.
- `parseDate` reads only digits and separators, local digits and the Gregorian year in every locale.
- `PinInput` completes once and takes a two-digit autofill.
- `Form` focuses the first control that can take the focus; tabindex -1 and disabled fieldsets are skipped.
- `TagsInput` splits pasted lines with CRLF and pastes over the selection. A time picker without the end of the day refuses 24:00. `parseDuration` reads the unit words of the locale.
- Choosing February from 31 January in `Calendar` lands on the 28th.
- `Tabs` keep one enabled tab in the Tab order when the model is missing or disabled. `Pagination` and `Progress` take only sane numbers. `Carousel` measures from the right edge in RTL and translates its roles. `Avatar` takes whole graphemes for initials.
- `DataTable` drags read geometry once a frame, follow only their own pointer and stop when the rows go away. Keys `1` and `"1"` stay apart.
- `useVirtual` shows the last rows after a filter under a deep scroll and watches the list element.
- A `DataTable` column of `160px` stays 160px at any root font size; `grow` below zero, `NaN` or `Infinity` counts as zero.
- `Tree` draws a branch 5000 levels deep and cuts a node that is its own ancestor with a warning.
- `Combobox` keeps no active option under `minLength`, `Select` opens on an enabled picked option.
- Two floating layers on one button share one anchor name, and the anchor name of the app comes back after the last one has left. A new anchor, popup, width or gap applies to an open layer; with CSS anchors the drawn side is read again on scroll.
- A layer placed by script stays inside `visualViewport`, above a phone keyboard.
- Two dialogs opened in one tick give the focus to the top one only. A dialog whose opener was removed gives the focus to the next row or to `restore` of `useFocusTrap`.
- A panel added to `body` after a dialog opened is inert too; a toast, tooltip or hover card of another app no longer stays reachable behind a modal.
- Escape and an outside press close only the top layer of their own document.
- `useScrollLock` pads the left side in RTL and adds no padding under `scrollbar-gutter: stable`.
- Overflow of `ScrollArea` watches only the added and removed children and measures once a frame. The thumb follows only the pointer that took it.
- A failed motion engine ends the enter and the leave of an overlay once and says which kind failed.
- In forced colors (Windows high contrast) `ScrollArea` and the other overlay bars give the place back to the system scroll bars.
- `DataTable` with `reorderable` warns only when a local `sort` is set, not for every sortable column.
- Icons: every glyph of the kit is its own export of `@momo-framework/ui/icons`, one glyph is 187 B gzip. `icons.system` of the plugin replaces the icons the kit draws itself (`close`, `expand`, `collapse`, `previous`, `next`, `check`, `clear`) in every component. A collection of the app wins over the bridge. Names like `lucide:x` are known after `install` or the plugin; without them call `registerIconCollection('lucide', LUCIDE)`. Collections given to `install` belong to that app only. A registered collection draws icons already on the page, aliases resolve on first use, a fetched SVG passes an allow list of elements and attributes.

## [0.20.11] - 2026-12-17

### Fixed

- `FileUpload` with one file keeps the chosen file when its replacement is refused (type, size) or the choice is cancelled; only the remove button clears it.
- `rules.pattern` checks a global or sticky `RegExp` the same way every time: it works on its own copy without `g` and `y`, so `lastIndex` of one field no longer fails the next, and the caller's `RegExp` is left alone.
- `useConfirm` answers no to the open question when the last `ConfirmDialog` leaves the page; a new host starts empty instead of holding a promise that never settles.
- `Form` focuses the first field that is still wrong and still on the page after `invalid`: a field the page hid or fixed in its handler no longer throws a `TypeError`.
- `Combobox` drops the search waiting for its pause when an option is picked or the list closes, so a late `search` no longer reopens stale results.
- `Select` keeps the active option over a new answer of the server, falls back to the picked option, then to the first open one, and to none on an empty answer; Enter never picks a row that is gone.
- `CommandPalette`, `Select`, `Combobox`, `TagsInput` and `NumberInput` ignore keys while a word is being composed (IME): the Enter that ends a composed word no longer runs a command or picks an option. One check, `composing()`, for the whole kit.
- `CommandPalette` walks its groups in the order they stand on the screen, groups are built in one pass, and with every command disabled no command is active and `aria-activedescendant` is empty.
- `Select` with chips finds each picked option in a map instead of searching the list per value.
- A repeated toast keeps the holds on it (pointer, queue) and takes the duration of the repeat; a toast that waits forever keeps its hold when a repeat gives it a time.
- `useVirtual` disposed before its first tick no longer attaches a scroll listener and a `ResizeObserver` to a scroller that outlives it; a start planned for an old scroller is skipped.

## [0.20.10] - 2026-12-16

### Fixed

- `Dialog` and `ToastViewport` take the attributes of the parent (classes, the scoped-style id of the component around them) on their layer: their root is a `Teleport`, so Vue could not hand them on and warned "Extraneous non-props attributes" on every server render of a page with a dialog.
- A virtual list (`DataTable`, `Select`, `Combobox`, `Tree`) does not start measuring on the server: it called `cancelAnimationFrame` there, and Nuxt logged an unhandled rejection on the first render of every such page. It starts once the page wakes up. `test/server.spec.ts` renders without `requestAnimationFrame` and `cancelAnimationFrame` now.
- The storybook project gives `afterEach` 90 s: the side-by-side presets story is measured in every preset and density and ran past 30 s on a loaded machine.

## [0.20.9] - 2026-12-12

### Added

- `action` slot of `Input` and `Textarea`: a button flush at the end of the field, like `Input.Search` of Ant Design and connected fields of Carbon. In `Input` the button sits inside the frame, its height, with the outer corners of the field; `Textarea` with an action is wrapped in `.m-textarea-group` with one border and one focus ring, the field keeps only its start corners round and the button its end corners. Class and style of the page go to the group.

### Changed

- The repeat count of a toast is a `Badge` in the tone of the toast, centred on the line of the title with `--m-space-xs` from it and mono digits (Sonner, Fluent), instead of an inline span with its own padding that sat off the baseline.
- An active filter in a column header of `DataTable` is a filled funnel in the primary colour, no background plate (AG Grid, Ant Design, SAP Fiori); the icon is `funnel` like the filter command of an app, `funnel` joins the icons of the kit.
- The header of a dialog has a border below it: always in a side panel (`position` `start` or `end`), in a centred dialog only while its body is scrolled (`data-scrolled` on the header). The gap between the title and the body is split between the header and the body, so the border never moves the content (Carbon side panel, Fluent drawer).

### Fixed

- A button inside a row of `Tree` keeps its icon in the middle: the tree styled every `label` and `toggle` part below it, so the label of a nested button stretched and pushed the icon to its start edge. The tree now styles only its own row parts.

### Tests

- A guard in `standards.spec.ts`: a stylesheet reaches a part shared by several components only by a direct path or with `data-scope`, not through any descendant. 17 older sheets are listed in `PART_LEAKS` until they are fixed.

## [0.20.8] - 2026-12-10

### Changed

- The close button of `Dialog` (and of a side panel) is a square of `--m-control-height-lg` with an icon of `--m-control-icon-size-lg`: 40–44 px to press and an 18–20 px cross by density, like the close of dialogs in Fluent, Carbon and Primer. It was about 26 px. A negative margin keeps the cross on the edge of the header, so the header does not grow.

### Tests

- The dialog story measures its close button: square, at least 40 px. The geometry guard of stories checks every open dialog in every preset and density.

## [0.20.7] - 2026-12-10

0.20.6 never reached the registry: a unit test that depended on GSAP timing failed on `main`.

### Fixed

- `createConfig({ motion })` takes the motion of overlays as `install` does. It ignored the option, so `createConfig({ motion: false })` still animated popups and dialogs.

### Tests

- The tests of overlays on GSAP check the tweens the kit starts, not a frame GSAP may draw later; a focus test inside a dialog runs without motion. Both failed now and then.

## [0.20.6] - 2026-12-10

### Fixed

- An icon in the default slot of `MButton` stands in the middle of the button. The label part was an inline box, so the icon sat on the text baseline, half a pixel to a pixel low; it is now a flex box like the leading and trailing parts. Text with a key or an icon inside the label gets the gap of the button too.

### Changed

- `MDialog`, as a dialog and as a side panel, takes `--m-dialog-background` (`surface.modal` of themes 0.4.1) instead of the popup surface: in the dark scheme it is one step above the page instead of two, under a softer backdrop.
- One stylesheet per component, `src/styles/components/<block>.css`, formatted by Prettier, instead of fourteen files that mixed components. `dist/styles.css` is the same.

### Tests

- Every story is measured in all 24 presets at three densities: an icon stands in the middle of its button, tab or menu item, and a button, field, select, segmented control or picker of size `sm`, `md` or `lg` is as tall as the control scale.
- A dialog and a side panel over the page have screenshots in both schemes.

## [0.20.5] - 2026-12-09

### Changed

- `MStat` puts its hint under the label, so the value always sits at the bottom of the tile: in a row of tiles the figures stand on one line whether a tile has a hint or not, as in Fiori KPI tiles.

## [0.20.4] - 2026-12-08

### Added

- `PaletteCommand.icon` (any icon source, as in `NavItem`), drawn before the label in part `icon`.
- `MSelect` slot `footer` (part `footer`, props `close`): a line under the list that stays in view while the list scrolls, such as a link to the page where the list is kept (as in Odoo "Create and edit…" and Salesforce "+ New"). Pressing it does not take the focus from the field.
- `MCommandPalette` shows the keys under the list (part `footer`, parts `key`): ↑ ↓ to move, ↵ to open, Esc to close; hidden on touch screens and from screen readers (the list already says it).

### Changed

- `MCommandPalette` stands at the top of the screen (`--m-palette-offset`, `min(12vh, 8rem)`) with a list up to `--m-palette-list-height`, so the window no longer jumps while results come and go, and takes the corners of a popup (`--m-overlay-radius`) instead of a dialog.
- Rows, group headings and the search field of `MCommandPalette` share the insets of select and menu popups (`--m-overlay-padding-*`, `--m-overlay-item-padding-x`, `--m-overlay-item-radius`): the text of a row starts under the text of the field, the list keeps a gap at the bottom instead of running into the corner, the active row is the neutral hover colour.
- `--m-shell-search` is 29rem (was 32rem).

### Fixed

- Dragging a row of `MDataTable reorderable` no longer brings a scroll bar across the table: the lifted row is no longer scaled up (it is lifted by its shadow only), and it stays between the first and the last row instead of following the pointer past the frame.

## [0.20.3] - 2026-12-08

### Added

- `PaletteCommand.description`: a second muted line under the label (part `description`, the label and it sit in part `label`), searched like the label.

## [0.20.2] - 2026-12-08

### Added

- `CommandPalette` searches on the server: with a `search` listener bound it no longer filters `commands` itself and emits `search` with the text on every change and with `''` on opening, like `MSelect`. `v-model:query` holds the text, `loading` shows a spinner (part `spinner`), sets `aria-busy` on the list and holds back "Nothing found" until the answer comes.

## [0.20.1] - 2026-12-08

### Added

- `DataTable` filters in the header: a column with `filter: { options, multiple? }` gets a funnel button after its label with a menu of values (one or several), `v-model:filters` holds the chosen values by column key, the header of a filtered column is marked `data-filtered`. The icon `list-filter`.
- `MSwitch aria-label`: names the track of a switch without visible text.

### Fixed

- The calendar, clock and duration buttons of `DatePicker`, `DateRangePicker`, `TimePicker`, `TimeRangePicker` and `DurationInput` stand at the end of a field of any width, with the clear button beside them: both sit in the new part `end`. Before, the popover wrapper kept the button of a range picker right after the dates.
- A switch in a table cell is drawn small and centred in the row instead of taller than the other cells.

## [0.20.0] - 2026-12-07

### Added

- `MDurationInput`: a length of time in minutes. It takes `90`, `1:30`, `1 h 30 min`, `1,5 ч`, `1ժ 30ր`, shows the length in words of the language (`1 hr 30 min`), steps by `step` on the arrows and by an hour with Shift, and offers the usual lengths behind a button (`presets`). `parseDuration` reads the same text. The kit has 88 components.

- `MToastViewport limit` (3 by default): at most three toasts on screen, the newest ones. A plain toast pushed out by newer ones closes; an error, a toast with `duration: 0` or with an action waits behind with its time stopped and comes back as others close. `useToast().shown` and `showAtMost(n)`.
- A repeated toast no longer stacks: the shown one counts up, `×2`, and its time starts over. `Toast.count`, the part `count`.

### Changed

- Dragging a row of a `reorderable` `DataTable` lifts it: the row follows the pointer with a shadow, the rows it passes slide out of its way, the place it will land stays open, and on release it settles into the place instead of jumping. Near the top or the bottom of its scrolling frame the list scrolls by itself, faster closer to the edge. Escape puts the row back. A screen reader hears the new place, `Row moved to place 3 of 10`, also after the arrows. Reduced motion keeps the places and drops the movement. Before, the rows swapped under the pointer without any movement.

### Fixed

- A closing `MSelect`, `MCombobox`, `MMenu`, `MPopover`, `MTooltip` or `MHoverCard` no longer jumps to the top left corner of the screen for the length of its leaving animation in browsers with CSS anchor positioning. `useFloating` took the anchor name off the field as soon as `open` turned false, while the popup was still on screen in the top layer; the name now lives as long as the component and moves when the anchor element changes.
- The side a popup leaves towards is read from the middles of the field and the popup, so a popup measured while it still slides in no longer counts as standing above its field and leaves downwards.

## [0.19.1] - 2026-12-07

0.19.1 never reached the registry: it ships inside 0.20.0.

### Changed

- `@momo-framework/motion` ^0.4.0 instead of ^0.3.0.
- The logo in the READMEs is the mark of Momo again, `png/mark/momo-mark-480.png` from `momo-framework/design-assets`.

### Fixed

- Storybook opens the stories on the colours of the preset again: Primary and Surface start on `default` and switch the colours of the components. `noir` and `neutral` stay in the sidebar, the toolbar and the docs pages of Storybook.

## [0.19.0] - 2026-12-07

### Added

- Russian for Storybook itself: the Language switch translates the sidebar, the toolbar, the addon panels, the docs blocks and the pages Introduction, Packages and Accessibility, and Storybook keeps the choice. Armenian keeps the chrome of Storybook in English.
- `momo-ui-skills build` writes the skill of a package into `dist/skills/momo-<package>`: the note of each component from `src/components/<Name>.md`, its props, events, slots and parts from `vue-component-meta`, a page per function with the signature from TypeScript. It stops when a component has no note, a `use*` export has no page, a link is broken or `SKILL.md` is over 500 lines.
- `momo-ui-skills --agents` copies the skills into `.agents/skills` too, `--list` prints them. The installer finds the skills of phone, charts, maps, media, qrcode and motion next to the skill of the kit.
- `@momo-framework/ui/skills` exports `buildSkill`, `checkSkill`, `findSkills` and `installSkills` for the packages and their tests.
- A test checks that the Russian and Armenian words of the kit have every key and placeholder of English.

### Changed

- Storybook opens on `noir` and `neutral` instead of the blue and grey of Material, and shows the drawn logo of Momo instead of the logo in code.
- The notes of the skill moved next to the components, from `skills/momo-ui/notes/*.md` to `src/components/*.md`, and the pages of the functions to `skills/momo-ui/functions`. The built skill links `references/components/<Name>.md` and `references/functions/<name>.md`.
- The logo in the READMEs is the PNG from `momo-framework/design-assets`.

### Removed

- The Patterns stories of Storybook and their screenshots.

### Fixed

- The sidebar of Storybook lists Motion and QR code once: the refs the packages declared in `package.json` no longer add a second copy.
- The overlay tests on GSAP waited for nothing and failed in some runs: they load GSAP before the first test.

## [0.18.0] - 2026-12-07

### Added

- Storybook shows the packages next to the kit: Charts, Maps, Media, Phone, QR code and Motion open in the sidebar from their own Storybooks, and the page Packages says which package holds which component and what it brings.

### Changed

- The kit runs on `@momo-framework/motion` 0.3: GSAP loads when the browser is idle or on the first animation, and a page with one button gets 34 KB gzip of JS instead of 63 KB. `useMotion().gsap` is a function now: `const gsap = await useMotion().gsap()`.
- A `DataTable` wider than its frame takes the keyboard focus and is a named region, so the arrow keys scroll it. Before, a keyboard user could not reach the hidden columns.
- The hint of `FileUpload` in English is `or drop here`, for one file and for many.

### Removed

- Source maps in `dist`: the package is 234 kB instead of 414 kB and 559 files instead of 787. The code in `dist` stays unminified and readable.
- `QrCode` and the `uqr` dependency moved to `@momo-framework/qrcode`. Install it and register `MQrCode` from there: the props, the parts and the tokens `--m-qr-dark`, `--m-qr-light` and `--m-qr-size` stay the same.
- The words `qr_code`, `rows_per_page`, `sort_ascending` and `sort_descending`: no component of the kit said them.

### Fixed

- An `EmptyState` in the aside of an `AppShell` panel sits in the middle of the free height: the rule for it pointed at a class `m-empty-state` that the component never had.

## [0.17.1] - 2026-12-06

### Added

- `Form` takes `:values`, and a `Field` with `name` reads its value from there: `<Field name="phone">` instead of `<Field :value="phone">` on every field.
- `rules.email`, `rules.pattern`, `rules.minLength`, `rules.maxLength`, `rules.min` and `rules.max` build the usual checks of a `Field` with the message of the app.
- `useFloating` takes `topLayer` and opens the popup in the top layer itself.
- `pnpm run visual` also compares a screenshot of each of the 325 stories in `material`, light and dark. A story leaves the screenshots with `parameters: { visual: false }`.

### Changed

- Menus, selects, popovers, tooltips and hover cards stand next to their trigger through CSS anchor positioning in browsers with `position-area` and `position-try-fallbacks`, Baseline since Firefox 147 in January 2026. The browser flips them on scroll without JS listeners. Other browsers keep the JS placement.

### Fixed

- A submenu in a right-to-left page opened to the right of its menu. It opens to the left now.
- Escape in a tooltip or a hover card inside a dialog closed the dialog. It closes the tooltip or the card first.
- A `HoverCard` inside a `Dialog` was inert: its links could not be clicked or focused.
- Dragging a row of a `DataTable` with `virtual` after a scroll put the row near the top of the list instead of under the pointer.

## [0.17.0] - 2026-12-06

### Added

- `Switch` takes `size`, `invalid` and `required`, from its props, the nearest `Field` or the defaults, as `Checkbox` does. Inside a `Field` with an error the track gets a red edge and the switch is announced as invalid and required.
- `Form` checks every `Field` inside it before `submit`: a field with `:value` and `required` or `:rules` shows its error after the focus leaves it or after the first try, a failed submit fires `invalid` with the problems in the order of the page and moves the focus to the first wrong control.
- `DateRangePicker`: a start and an end date in one control, typed or picked in one calendar. `Calendar` takes `range` and lights the days up to the pointer while the end is open.
- `HoverCard`: more about a link or a name on hover or focus, with delays to move the pointer into the card. A touch does not open it.
- `ContextMenu`, `Toolbar` with one tab stop and arrow keys, `Heading`, `Text` and `Link` that goes through `RouterLink` inside the app and opens other sites in a new tab.
- `virtual` on `DataTable`, `Select`, `Tree` and `Combobox` draws the rows in view and 6 more on each side. Screen readers keep the full count from `aria-rowcount`, `aria-setsize` and `aria-posinset`.
- `Menu`: submenus through `items` on an item, headings through `group`, links through `href`, checkboxes through `kind: 'checkbox'`, and the `select` event.
- `size` and the defaults of `useDefaults` on `Textarea`, `TagsInput`, `FileUpload`, `ColorPicker`, `Rating` and `Slider`; `Slider` also takes `invalid` and `required`.
- `registerIconCollection()` and `icons.collections` take a whole set of `@iconify-json/*` with its aliases and sizes. Names such as `lucide:trash-2` are aliases there and were drawn empty before.
- `SECURITY.md`: how to report a vulnerability privately on GitHub.
- Screenshots of `material`, `carbon` and `fluent`, light and dark, in `pnpm run visual` and in CI; the workflow Visual references draws them again.

### Changed

- Dialogs, menus, selects, popovers, tooltips, hover cards and toasts open in the top layer of the browser through `popover="manual"`, above any `z-index` of the app. Unstyled mode and browsers without `popover` keep the layers of `--m-layer-*`.
- The kit needs `@momo-framework/themes` 0.4.0. The thumb of a checked `Switch` takes its size from `switch.thumbChecked`: 24 px instead of 16 px in `material`.
- An error toast stays until it is closed, WCAG 2.2.1. Other toasts still close after 2 seconds; `duration` gives an error a timer back.
- `icons.fallbackToApi` is off: an unknown icon name no longer sends a request to `api.iconify.design`. Vue warns once in development about an unregistered name and about a name without a collection, such as `"check"`.
- An open `Dialog` makes the rest of the page `inert`, a dialog under a nested one included; toasts stay reachable.
- `styles.css` is minified with Lightning CSS: 20.7 KB gzip instead of 21.6 KB with the new components in it.
- The kit is described as Vue components for web applications, not only for CRM: the README in three languages, the description of the package, the Storybook introduction, the skill and `DESIGN.md`. `DESIGN.md` lists all 23 presets instead of 7.
- A tooltip no longer opens from a touch: a finger has no hover to close it, and the tooltip stayed over the screen until the next tap.
- The last crumb of `Breadcrumbs` shows its full text on hover when it is cut with an ellipsis.

### Deprecated

- `Dialog` `position: 'left'` and `'right'`: use `'start'` and `'end'`, which follow the reading direction. Vue warns once in development; the physical sides go away in 1.0.

### Fixed

- The stories drew more than 160 icons empty: their names had no collection (`"arrowLeft"`, `"checkCircle"`). A story now fails on any warning of Vue.
- `DataTable`, `Select` and `Tree` find the selected and the expanded rows in a set instead of searching the array for every row. A table of 5 000 rows with all of them selected made 25 million comparisons per render.
- `DataTable` sorts text by the language of the kit instead of the language of the browser.
- An open menu, select or popover reads the layers of the parents of its anchor once when it opens, instead of on every frame of a scroll.


## [0.16.5] - 2026-12-05

### Fixed

- `MCommandPalette` names its dialog for screen readers. 0.16.4 never reached the registry: the accessibility check caught the nameless dialog while it was closing.

## [0.16.4] - 2026-12-05

### Fixed

- `MDataTable` keeps the reorder grip, the selection boxes and the chevron of the hidden columns at their width in the corners of each row. When every data column had a width, the browser spread the spare room over all columns and the grip drifted to the middle of a wide cell, a different place on every screen. Now a data column takes the spare room, and the service cells stay pinned to the edges when the table scrolls sideways.

## [0.16.3] - 2026-12-05

### Added

- `MSelect` tells when its list opens and closes through `v-model:open`, so a select that searches on the server asks for its options only when someone opens it.

## [0.16.2] - 2026-12-05

### Changed

- `MSelect` with a `@search` listener shows the options as they come: the server searches, the select does not filter them again, so a match in another language or by code stays visible.

## [0.16.1] - 2026-12-04

### Added

- `MStack grow` stretches a stack down to the bottom of `MAppShell`: every column on the way from the main area grows with it and keeps its width. A paged list puts its pager last in a growing stack, so the pager stands at the bottom of the window on a short page.

## [0.16.0] - 2026-12-04

### Removed

- `PhoneInput` and `libphonenumber-js` left the kit for `@momo-framework/phone` with its own Nuxt module (`@momo-framework/phone/nuxt`): an app without phone numbers no longer loads the library. The `phone_country` message went with it.

## [0.15.42] - 2026-12-04

### Fixed

- `MSkeleton` with a `width` takes only that width: before, its box stretched to the whole row, so skeletons meant to sit in one row (marks of free time, chips) stood in a column and the form grew while it loaded.

## [0.15.41] - 2026-12-04

### Changed

- `MList` is generic over its items, as `MDataTable` over its rows: the slots get the item with its own fields.

## [0.15.40] - 2026-12-04

### Added

- `MPanel aside`: a settings section with the title, the description and the actions on the left and the body with the footer in a box on the right (part `content`); on a narrow screen the box goes under the title.

## [0.15.39] - 2026-12-04

### Added

- `MList`: rows read as a whole, each with an icon, a title, a line under it and actions on the end, split by a thin line; slots `title`, `description`, `actions`. For the devices of an account instead of a table without columns to compare.

## [0.15.38] - 2026-12-03

### Fixed

- The fix of 0.15.37 for tables rendered on the server. 0.15.37 never reached the registry: its server test did not typecheck.

## [0.15.37] - 2026-12-03

### Fixed

- `MDataTable` with a column `priority` rendered on the server: it measured the page through `getComputedStyle`, which the server has not, and the page answered 500. The table now measures only after it is mounted and renders every column on the server. A server render test keeps it.

## [0.15.36] - 2026-12-03

### Added

- `MDataTable` fits a narrow frame: a column with `priority` leaves first when the table is wider than its frame (the biggest number first, columns without it stay), and a chevron at the end of each row opens the hidden values under the row through the same cell slots. Parts `expand`, `toggle`, `detailsRow`, `details`, `detailsList`, `detail`; message `more_columns` in en, ru, hy. A story and the note.

## [0.15.35] - 2026-12-03

### Fixed

- `MSplit` with no `aside` slot no longer keeps an empty side column: the main column takes the whole width, so a thread whose side panel is closed is not squeezed.

## [0.15.34] - 2026-12-02

### Added

- A chat screen from the kit: `MConversationItem` (a row of a chat list, always two lines: title and time, then a status dot, the author, a one-line preview and the unread count; channel icon on the avatar; `active`, link through `as`), `MMessageGroup` (messages of one author with the author and the time once), `MMessage` (a flat bubble up to 65 characters wide, `side`, `failed`, slots `extra` for bot buttons and `footer` for delivery) and `MDateDivider` (a line with the day, or with `tone="primary"` where new messages begin). Notes in the skill and a story.

## [0.15.33] - 2026-12-02

### Added

- `MTimeline` slot `details`: content under the title, time and description of an event, such as what changed in a record, without redrawing the event through the `item` slot. Its part is `details`.

## [0.15.32] - 2026-12-02

### Fixed

- A dialog opened over another dialog is on top of it. Every dialog was teleported to `body` with the same z-index, so the one earlier in the DOM lost: the host of `MConfirmDialog`, mounted with the app, opened its question under an open editor, where nobody could see or press it. Open dialogs now stack by the order they opened (`--_order` over `--m-layer-modal`), as PrimeVue and Element Plus do.

## [0.15.31] - 2026-12-02

### Fixed

- 0.15.30 never reached the registry: a component left mounted by one test played its entrance after the test environment was gone. Every test now unmounts what it mounted (`enableAutoUnmount`), so nothing animates after its test ends.

## [0.15.30] - 2026-12-02

### Fixed

- Every module under `dist/components/` has its own `X.d.ts`, and `./components/*` points its types there. momo-nuxt registers components by file without the extension, and TypeScript found only `X.js`, so in 0.15.28 and 0.15.29 every component in a Nuxt app was typed `any`: props went unchecked and event arguments lost their types. The build fails if a component module has no declarations.

## [0.15.29] - 2026-12-02

### Changed

- On momo-motion 0.2: ScrollTrigger, SplitText and Lenis load only when `v-reveal`, `v-parallax` or smooth scroll is used, so an app that only opens dialogs and menus ships GSAP core alone, about 27 KB gzip less on the first load. `useMotion().scroll()` replaces its `ScrollTrigger` and `SplitText` getters, and `startSmoothScroll()` returns a promise.

### Fixed

- Storybook tests play motion at a finite speed: momo-motion refuses `Infinity` since 0.1.1, and the stories that check an overlay wait for its entrance.

## [0.15.28] - 2026-12-02

### Changed

- The kit is built module by module: every component is its own file in `dist/components`, so an application loads a component with the page that uses it. `PhoneInput` brings `libphonenumber-js` and `QrCode` brings `uqr` only to the pages that show them, not into the entry of the application.
- `@momo-framework/ui/components/<Name>` imports one component without the rest of the kit.
- The size budget measures the core every application loads and each component on its own.

### Fixed

- `Select` and `Combobox`: the list is as wide as its field, not wider, and never wider than the window. A long description of an option wraps and stops at two lines, the full text is in its title. `popupWidth` gives a narrow field a wider list on purpose, as the country of `PhoneInput` does.
- `PhoneInput` shows a reserved example of the picked country as its placeholder, in the national form of that country. A `placeholder` given by hand still wins.

## [0.15.27] - 2026-12-01

### Fixed

- `PhoneInput`: the number starts at the same place for every country. The flag and the calling code have columns of their own width, so neither the emoji font nor the length of the code moves the field.

## [0.15.26] - 2026-12-01

### Added

- `fill` of `Container`, `Split` and `Panel`: a screen as high as the window, such as a chat. The columns take the whole height, the body of each panel scrolls and its header and footer stay. Below 64rem the page scrolls as before.

## [0.15.25] - 2026-11-30

### Added

- `Grid` with both `columns` and `min` shows at most that many columns and fewer when its container is too narrow for each to be `min` wide: two fields side by side in a wide dialog, one under the other in a narrow window.

### Changed

- `DescriptionList` fits its columns to the width of its container, not of the screen: `columns` is the most it shows, a column narrower than 12rem (20rem with `layout="inline"`) drops to fewer. Three columns in a dialog or beside an open side panel no longer squeeze the values.

## [0.15.24] - 2026-11-30

### Added

- `Tag` has a `trailing` slot after the text.

### Changed

- The slot `chip` of `Select` gets only `option`; `index` is gone.

### Fixed

- The cross of a `Select` chip sits in the chip's `trailing` slot, so it no longer falls under the text, and the field keeps the height of a one-line control around one row of chips.

## [0.15.23] - 2026-11-30

### Fixed

- 0.15.22 never reached the registry: a lint error in its tests stopped the pipeline. This release carries the chips of `Select`.

## [0.15.22] - 2026-11-30

### Added

- `Select` with `multiple chips` shows the choice as chips inside the field in the order it was picked; a cross on a chip or Backspace takes one off, the slot `chip` marks one of them.

## [0.15.21] - 2026-11-30

### Fixed

- `PhoneInput` keeps a space between the flag and the calling code, and the country picker has one width for `+7` and `+374`, so number fields of several phones stand in one line.

## [0.15.20] - 2026-11-30

### Fixed

- `PhoneInput` reads a number written the national way of the default country (`091 204 118`), not only E.164, so numbers saved before it keep showing instead of an empty field.

## [0.15.19] - 2026-11-30

### Fixed

- The number field of `PhoneInput` shrinks with its column: its width counted the field of the input, so in a narrow grid cell it ran into the next one.
- `useFocusTrap`, `useFloating`, `useScrollLock`, `useDismiss` and `useFullscreen` clean up when their effect scope stops, not only when a component unmounts: used inside an `effectScope` they kept their listeners, the scroll lock and the layer open after the scope was gone. On the server the cleanup does nothing.
- Icons given as components in `NavList`, `Menu` and `SegmentedControl` are no longer made reactive, which Vue warned about and which cost a deep proxy for every item.

### Changed

- `useLang(props)` gives the language of a component that takes `locale`; the date and time components use it.
- The bundle budget is 74 KB gzip: `PhoneInput` took the last of the 72.

## [0.15.18] - 2026-11-30

### Added

- `PhoneInput`: a phone number with a searchable country picker (flag and calling code, Armenia by default). The number formats as typed, digits the country cannot hold are dropped, a pasted `+…` or `00…` number switches the country, and `v-model` is E.164 once the number is possible. `countries` and `exclude` shape the list. Numbers come from `libphonenumber-js`, a dependency kept outside the bundle.
- `phone_country` message.

## [0.15.17] - 2026-11-30

### Added

- `ColorPicker` takes `hex: false` and shows the native picker and the swatches without the field for a hex code.

### Fixed

- The hex field of `ColorPicker` fits all seven characters: its width counted the padding, so `#00ab55` showed as `#00ab`.

## [0.15.16] - 2026-11-26

### Fixed

- `formatDuration()` and the length beside `TimeRangePicker` write hours and minutes with the words of the kit in English, Russian and Armenian, and with Intl in other languages. Node has the Armenian units and Chromium does not, so a page rendered on the server said "30 ր" and the browser "30 min", and every page with a time range failed hydration.

### Added

- `duration_hour` and `duration_minute` messages; an app that registers its own language through `registerMessages()` gives them too.

## [0.15.15] - 2026-11-26

### Fixed

- `NumberInput` keeps every decimal that was typed: the step no longer rounds the value, so `0.012` with `step: 0.1` stays `0.012` and `-1.5` in a currency field stays `-1.5`. Only `format.maximumFractionDigits` limits what is kept. The arrows and buttons step without float noise (`0.2 + 0.1` is `0.3`), also for steps like `1e-7`.
- The focus trap of `Dialog` and the mobile sidebar also brings back a focus that left by pointer or by code, not only by Tab; menus, selects and popovers opened above it keep theirs.
- `DataTable` takes rows of any object type, interfaces included, not only `Record<string, unknown>`; `rowKey` stays checked against the row and an empty `rows: []` still compiles.

## [0.15.14] - 2026-11-25

### Added

- `Clock`: a round dial to pick a time, hours then minutes, like the clock of Android. Drag or tap the dial, type digits, step with the arrows; 24-hour dial with an inner ring or 12-hour with AM/PM by the language; `min`, `max`, `step` and `unavailable` grey out what cannot be picked.
- `TimePicker`: a time field, typed in many shapes (`930`, `9:30`, `9.30 pm`) or picked on the `Clock` in a popover. The value is minutes of the day.
- `TimeRangePicker`: a start and an end in one control with the length beside them; the dial goes from the start to the end, moving the start keeps the length, and the end may be 24:00.
- `formatTime`, `parseTime`, `formatDuration` and `hourCycleOf` helpers.

### Changed

- A change of theme or language cross-fades the whole page instead of opening as a circle; CSS transitions stay off while it runs, so colours change once. `withViewTransition(change, kind)` takes `'fade'` or `'morph'`, `originOf` is gone.

## [0.15.13] - 2026-11-23

### Added

- `Tree` takes `size` (`sm`, `md`, `lg`): the row is as tall as a control of that size, the chevron grows with the text.

### Fixed

- A click on a branch row of `Tree` opens or closes it, not only selects it; children line up under the label of the parent.
- `DataTable` no longer twitches its empty state: skeleton rows show only on the first load, and the body fades in again only when the shown rows change, not on every new array.

## [0.15.12] - 2026-11-21

### Added

- `Field` takes `size` and passes it to the control inside: `Input`, `PasswordInput`, `NumberInput`, `Select`, `Combobox`, `DatePicker`, `PinInput`, `SegmentedControl`, `RadioGroup` and `Checkbox`. The own `size` of a control still wins, then the field, then `defaults`.
- `DatePicker`, `RadioGroup` and `Checkbox` take `size` (`sm`, `md`, `lg`), so a large form has every control of one size.

## [0.15.11] - 2026-11-21

### Fixed

- `QrCode` keeps its size: the base 1em rule for bare svg no longer outranks the class of a component.

## [0.15.10] - 2026-11-21

### Fixed

- The actions of a `Panel` stay off paper: buttons do nothing in print.

## [0.15.9] - 2026-11-21

### Fixed

- `DatePicker` inside a `Field` fills its width like the other fields.

## [0.15.8] - 2026-11-21

### Changed

- `Container` of size `xxl` is back to 96rem wide.

## [0.15.7] - 2026-11-21

### Changed

- `Container` of size `xxl` is 112rem wide instead of 96rem.

## [0.15.6] - 2026-11-20

### Added

- `AppShell` plays the `aside` in and out: the column grows from no width and folds back when its slot goes, so the page makes room smoothly instead of jumping. `aside` is a new kind of the overlay motion config.
- A `Panel` placed straight in the `aside` of `AppShell` docks: no frame, its header has the height of the shell header with one border line across, the body scrolls and the footer stays at the bottom.

### Fixed

- The header of `AppShell` keeps one height whatever sits in it, and the brand of the sidebar takes that height with a border under it, so the brand, the header and the aside line up.
- The search in the header of `AppShell` fills the header up to `--m-shell-search` (32rem).

0.15.5 never reached the registry; its change ships here.

## [0.15.5] - 2026-11-20

### Added

- `AppShell` prints only its main content: the sidebar, the header, the bottom bar and the aside stay off the paper.

## [0.15.4] - 2026-11-20

### Fixed

- A `DataTable` inside a `Dialog` keeps its header row: the rules of the dialog header, body and footer reached every part with the same name inside, so the header cells of the table stacked into one column and its body took the padding and the scroll of the dialog. `Dialog`, `Panel`, `Alert`, `Tabs` and `Toast` now style only their own parts, and a test of the standards keeps it that way.
- An icon-only `SegmentedControl` (`hideLabel`) shows the label of each segment as a tooltip.

### Changed

- A single `Stack` in the footer of a `Dialog` takes the whole width, so actions of a side sheet can stand one under another with `block` buttons.

## [0.15.3] - 2026-11-19

### Fixed

- An `attached` `ButtonGroup` joins buttons wrapped in a `Tooltip` too: before, a button with a tooltip kept its own rounded shape and stood apart from its neighbours.

## [0.15.2] - 2026-11-19

### Added

- `Stat` takes `loading`: a skeleton holds the line of the value, so a tile keeps its height while the data comes.

### Fixed

- The value of `Stat` sits at the bottom of its tile: in a row of `Card`s a label on two lines no longer pushes its value below the others.
- A row of a reorderable `DataTable` drags up past any number of rows: the drag follows the pointer on the window, so the browser no longer drops it after one step when the dragged row moves in the DOM.

## [0.15.1] - 2026-11-18

### Fixed

- The sidebar of `AppShell` scrolls only its navigation: the brand and the footer stay in place.

## [0.15.0] - 2026-11-18

### Changed

- `useConfirm()` rejects with an error when no `MConfirmDialog` is mounted instead of a promise that never ends.
- The months and years of `Calendar` are a group of buttons with one tab stop and arrow keys, `Home` and `End`, instead of a `listbox` of `option` buttons, which no screen reader reads right. The chosen month or year has `aria-current`.
- The cross of a `Tag` takes its name from `aria-labelledby`: "Remove" plus the label of the tag, so the slot renders once and any content of it names the button.
- Toasts speak through one live region named "Notifications"; only an error has `role="alert"`, the others no longer announce twice.
- The phone drawer of `AppShell` is modal: it traps the focus, locks the scroll of the page and gives the focus back on close.
- Items of a `Menu` between separators sit in a `group`.
- `Accordion` with more than six sections renders its panels without `role="region"`; `Collapsible` takes `region` to switch it off.
- `dir` given to the plugin stays when the language changes through `useLocale().set`; `MomoUIConfig.dir` holds it.

### Added

- `Tree` opens every sibling with `*` and jumps to a row by its first letter.
- `Textarea` with `autosize` fits again when its width changes.
- Storybook: the Accessibility page covers the new keys and behaviour.

### Fixed

- `Select` with search leaves `Home` and `End` to the caret of the search field.
- `CommandPalette` scrolls the active command into view after `Home` and `End` too.

## [0.14.0] - 2026-11-18

### Added

- Windows high contrast: under `forced-colors: active` the checked box, the switch, the radio, the progress, the slider and the selected option, day, row, tree item and page take the system `Highlight`; disabled controls take `GrayText`; popups and buttons get a visible border.
- `firstDayOf(locale)` and the date helpers `toIso`, `fromIso`, `today`, `addDays`, `addMonths`, `parseDate`, `formatNumeric` are exported.
- `Calendar` takes `autofocus`, which puts the focus on the chosen day when it appears.
- Storybook: a Foundations/Accessibility page with the keyboard of every component and what the kit does for focus, hover, contrast, motion, direction and screen readers; stories with checks for the week start of a locale, the hoverable tooltip and the palette shortcut on any layout.

### Changed

- `Calendar` and `DatePicker` start the week on the day of the locale (Monday in Armenian and Russian, Sunday in American English) when `firstDay` is not set. The default used to be Monday for every language.
- `Tooltip` stays open while the pointer moves from the trigger onto it and while it is there (WCAG 1.4.13); its Escape listener lives only while it is open.
- `useFloating` reports a centred placement as `bottom` or `top`, the values of `Placement`, instead of `bottom-center`, and follows a resize of the anchor too.
- A full `TagsInput` is read-only, not disabled, so Backspace still removes the last tag.
- `Progress` never reports `aria-valuenow` above its maximum, and a maximum of 0 draws an empty bar.
- `Stat` writes its delta in the percent format of the locale.
- `useFullscreen().enter`, `exit` and `toggle` resolve to `false` when the browser refuses.

### Fixed

- Focus traps stack: only the newest open dialog moves the focus, a focus that escaped by a click comes back on the next Tab, hidden and `display: none` elements are no stop of the trap, and unmounting an open trap gives the focus back.
- `useScrollLock` adds the scrollbar width to the padding the page already has and restores only the overflow and padding it changed, not the whole inline style of `<body>`.
- A toast paused under the pointer or the focus resumes with the time it had left instead of a full new countdown.
- `Ctrl K` and `⌘ K` open `CommandPalette` on a Russian or Armenian layout: the physical key counts.
- Escape no longer closes a layer while an input method is composing, and an outside press is found through `composedPath()`, so a click inside a shadow root or on a node removed by the click counts right.
- A view transition skipped by the browser no longer leaves an unhandled promise rejection.
- An overlay whose motion fails still opens and closes.
- The kit sets `lang` and `dir` of `<html>` on install, not only on the first change of language.
- `Select` gives groups of the same name that are not next to each other their own keys, and typing the same letter again walks the options that start with it.
- `Menu` typeahead ignores Space and shortcuts with Ctrl, Alt or Meta.
- `PinInput` keeps its cells in order whatever order Vue fills the refs.
- `NumberInput` reads the digits, the decimal sign and the minus sign of the locale (`−12,5`) and gives a formatted value to screen readers with `aria-valuetext`.
- `Slider` draws no `NaN` when `min` equals `max`.
- `FileUpload` keeps the drop highlight while the drag moves over its own children.
- `ScrollArea` notices content that grows without a resize of the box.
- `Carousel` scrolls to the right slide whatever the offset parent and the direction, and clears its timer on unmount.
- `Tabs` build ids from the position, so a value with a space gives a valid id.
- `AppShell` gives its sidebar a unique id, so two shells on one page do not share `aria-controls`.
- `Breadcrumbs` no longer writes `[object Object]` into `href` for a route object without a router.
- `Stepper` hides its status words through `VisuallyHidden`, so they stay hidden in the unstyled mode too.
- `ThemeSwitcher` follows a change of the system scheme.

## [0.13.0] - 2026-11-17

### Changed

- Every motion of the kit runs on GSAP through `@momo-framework/motion`: the enter of an alert, a field error, an empty state, the rows of a table, a tab panel, the check of a checkbox, the icons of the password input, the nav of the app shell, the ripple and the selection bar. The CSS keyframes and the transition classes `m-pop`, `m-fade`, `m-dialog-*`, `m-toast-*` and `m-selection-bar-*` are gone. `motion: false` and the unstyled mode keep everything still. Only the endless loops of the spinner, the skeleton and the progress and the view transitions stay in CSS: they run on the compositor and GSAP cannot reach the view transition pseudo elements.
- `OverlayTransition` has no `name` prop: with motion off an overlay shows and hides at once.
- The size of an `svg` inside a component of the kit falls back to `1em` only when it has no `width` or `height` of its own, so a chart or an image in SVG keeps its size.

## [0.12.2] - 2026-11-17

### Added

- The skill covers the functions of the kit: `api/<name>.md` for every composable, `tokens`, `vRipple`, `registerIconCollection` and `withViewTransition`, with a note and the signature taken from the types by the TypeScript checker. `SKILL.md` lists them under Functions. The build and a test fail when a `use*` export has no note or a note names something the kit does not export.

### Fixed

- `SKILL.md` names what Nuxt auto-imports: `tokens` is `momoTokens` there and `useColorMode` is the one of `@nuxtjs/color-mode`.

## [0.12.1] - 2026-11-17

### Fixed

- 0.12.0 never reached the registry: the new paths of `MDataTable` reordering left coverage under 100%. Tests now cover a drag that ends where it began, a cancelled drag, a right click, the arrows at both ends and the empty row. The guards that could not run are gone. Same components as 0.12.0.

## [0.12.0] - 2026-11-17

### Added

- A skill for AI agents in the package: `pnpm exec momo-ui-skills` puts `.claude/skills/momo-ui` into the project. `SKILL.md` has the rules of the kit, layout, forms, overlays, tables and theming, and an index of the components; `components/<Name>.md` has the notes of each component and its props, events, slots, parts and types, generated from the code by `vue-component-meta`. A test keeps a note for every component.
- `MDataTable` `reorderable`: a grip at the start of each row. Press and hold it to drag the row, or focus it and move the row with the up and down arrows. The table emits `reorder` with every key in the new order and shows that order until `rows` changes. The local sort is off while rows are reorderable. New parts `handle` and `grip`.

### Fixed

- `MTooltip` no longer jitters: it fades in place instead of scaling from 0.9 and shifting 2px, which made small text shimmer, and it is `max-content` wide, so text near the edge of the window no longer wraps, gets measured and jumps.

## [0.11.0] - 2026-11-14

### Added

- `MCalendar` zooms out: the title opens the months of the year and then the years, twelve at a time, so a date decades back is three clicks away. `start-view="years"` opens an empty calendar on the years, for a birth date. Arrows step a month, a year or twelve years with the view, and stop at `min` and `max`.
- `MDatePicker` is typed into: the date goes in the order of the language (`12.04.1990` in Russian and Armenian, `4/12/1990` in American English), with any separator, a four-digit year and a check that the day exists and lies in the range. A wrong date marks the field invalid and keeps the last good value. The placeholder shows a sample date in the format of the language.
- `dateOrder()`, `parseDate()`, `formatNumeric()` and `sampleDate()` in the date helpers.

### Changed

- `MDatePicker` is an input with a calendar button instead of one button: its parts are `root`, `input`, `trigger`, `icon` and `clear`; `value` is gone. The field label names the input, the button is "Choose a date".

## [0.10.1] - 2026-11-11

### Fixed

- 0.10.0 never reached the registry: a timer of GSAP ScrollTrigger left by a test of motion fired after the test environment was gone and failed the run now and then. The test cleans it up. Same components as 0.10.0.
- A second push to `main` no longer cancels the pipeline of the first.

## [0.10.0] - 2026-11-10

### Added

- `Rating`: a score as stars, native radio buttons underneath, `readonly` reads as one image with the value in words.
- `TagsInput`: short words in one field, Enter or a comma adds, Backspace removes the last, a pasted line is split; `max` and `unique` refuse through the `refuse` event.
- `FileUpload`: a drop zone over a native file input with a list of files; `accept`, `maxBytes` and `maxFiles` are checked before a file joins the list.
- `Tree`: a hierarchy with one Tab stop, arrows that open, close and walk it and swap in a right-to-left page; `v-model:selected` and `v-model:expanded`.
- `Calendar` and `DatePicker`: a month as a keyboard grid (days, weeks, Page Up and Down for months, with Shift for years), dates as `YYYY-MM-DD` strings that never move with the time zone, `min`, `max` and `unavailable`, names of months and weekdays from the language of the kit.
- `Carousel`: native scrolling with snap points, buttons and dots that follow it, `perView` and `loop`, an instant jump under reduced motion.
- `ColorPicker`: the picker of the system, a hex field and swatches, always six lower-case digits.
- `CommandPalette`: every action behind Ctrl+K or Cmd+K, a combobox over a listbox, groups, disabled commands skipped by the arrows.
- Lines of the new components in English, Russian and Armenian.

A drawer needs no component of its own: `Dialog` with `position="end"` or `"start"` is the side panel, see its story.

## [0.9.2] - 2026-11-09

### Fixed

- A horizontal `Stepper` no longer stretches the card or column it sits in: titles did not wrap, so four steps in a narrow form pushed it wider than its width. It now takes the width it is given; below 36rem only the current step keeps its title, the rest show the marker and keep the title for screen readers. Long titles end with an ellipsis.
- The line between the steps of a vertical `Stepper` runs unbroken from marker to marker through the middle of them; it had gaps and sat a pixel aside. Titles of a vertical stepper wrap.

## [0.9.1] - 2026-11-09

### Fixed

- Pages rendered on the server, such as in Nuxt, no longer fail to hydrate around `Tooltip`, `ToastViewport`, `Dialog`, `Menu`, `Popover`, `Select` and `Combobox`. They teleported to `body` already on the server, where the body is assembled apart from the page, so every tooltip of a navigation list shifted by one and ids did not match. They now render in place until the page is mounted and move to the body right after. A dialog open from the start traps the focus and locks the scroll once it is in the body.
- `Tabs`, `Select` and `Combobox` brought no ripple and warned `Failed to resolve directive: ripple` in apps that do not register the directive globally, such as Nuxt with `@momo-framework/nuxt`. They import it themselves now.

## [0.9.0] - 2026-11-09

### Added

- `SelectionBar`: actions on the chosen rows of a table. It slides in above the table with the first row and away with the last, so the table moves instead of jumping; built from the surface, frame, radius and shadow of the table; the count is announced to screen readers; "Clear selection" is built in.
- `PasswordInput`: an eye to show the password, a warning while Caps Lock is on, an optional strength bar and rules that tick as the person types. `rules` takes the four rules of the kit (`minLength`, both cases, a digit, a symbol) or a list of `{ label, test }`. Type `PasswordRule`.
- `QrCode`: a real, scannable QR code of any text through `uqr`, drawn as one path, dark on white in both schemes, with `correction` and a quiet zone (`margin`). Tokens `--m-qr-dark`, `--m-qr-light`, `--m-qr-size`.
- `Column.hideLabel` of `DataTable` keeps the name of a column for screen readers only.
- A clickable row of `DataTable` takes the focus and opens by Enter; `rowClick` now gets a `MouseEvent` or a `KeyboardEvent`.
- Motion where something changes: the mark of a checkbox pops in and the box gives under the press, the dot of a radio grows, the thumb of a switch swells under the press, the indicator of a tab grows from the middle, rows of a table fade in when they arrive, a table being reloaded dims its rows, the content of a tab panel fades in, an error under a field slides in, an alert rises, an empty state comes in line by line, the spinner of a loading button fades in, the chevron of the collapse button turns.
- Words `selected`, `clear_selection`, `qr_code`, `show_password`, `hide_password`, `caps_lock`, `password_*`, `strength_*`, `rule_met`, `rule_unmet` in English, Russian and Armenian.
- Storybook: patterns of a clinic CRM rebuilt and extended: patients with bulk actions, a patient record, calls (incoming, unknown number, in progress, after the call, missed), overview, schedule of the day, team and invitations, activity, invoice, messages, import from a spreadsheet, command palette, notifications, error pages, onboarding, settings.

### Changed

- The collapse button of `AppShell` shows one chevron that turns with the state instead of two panel icons.
- `Dialog` draws its header and footer as plain blocks: a `header` and a `footer` outside of a section counted as extra banner and content info landmarks of the page.

### Fixed

- With reduced motion the spinner, a spinning icon and an indeterminate progress bar kept still and looked frozen. They now turn slower instead of stopping.
- Arrow keys of `Tabs` walked the wrong way on an RTL page.
- A column of `DataTable` without a label, such as actions or an avatar, left an empty header cell that screen readers announced and axe reported. It is now a plain cell.
- The QR code of the authentication patterns in Storybook was random pixels that no app could scan.

## [0.8.3] - 2026-11-08

### Fixed

- A popup of `useFloating`, such as the list of a `Select` in a dialog, no longer jumps when it opens: it is placed before the first paint instead of a frame later at the corner and below the dialog. It follows its own size, so a filtered list above the trigger stays attached, and a scroll inside the popup no longer moves it.

## [0.8.2] - 2026-11-08

### Fixed

- 0.8.0 and 0.8.1 never reached the registry: branch coverage stopped their pipelines. This release carries both.

## [0.8.1] - 2026-11-08

### Fixed

- The icon of a negative or disabled item of `Menu` takes the colour of its label instead of staying grey.

## [0.8.0] - 2026-11-08

### Added

- Icons by Iconify name: `Icon` takes `lucide:trash-2`, the data of a glyph (`{ body, viewBox }` or the Iconify shape) and a `spin` flag. The glyphs of the kit come from lucide and are known under `lucide:*` without setup.
- `registerIconCollection(prefix, icons)` and `install(app, { icons: { collections } })` register glyphs of the app; a registered name covers a built-in one.
- An unknown name is fetched once from the Iconify API (`icons.apiEndpoint`, off with `icons.fallbackToApi: false`), and `icons.bridge` hands every name to a component of the app, such as the icon of Nuxt.
- `icon` of `NavList`, `Menu` and `SegmentedControl` takes a name, glyph data or a component.
- Exports `ICON`, `LUCIDE`, `lookupIcon`, `normalizeIcon`, `parseIconName`, `isIconData`, `isIconProp`, `resetIconRegistry` and the types `IconData`, `IconifyIcon`, `IconProp`, `IconSource`, `IconOptions`, `IconConfig`.
- Branches of `NavList` unfold in a framed panel, the chevron turns with `rotate` and lights up on hover.

### Changed

- The glyphs of the kit are drawn from lucide by `scripts/build-icons.mjs`; `lint` and `build` check that `src/icons/lucide.ts` is up to date.

### Removed

- `iconNames` and the old `IconName` of `icons.ts`: `IconName` is now a key of `ICON`.

## [0.7.2] - 2026-11-08

### Fixed

- A ghost or link button no longer sinks when pressed: without a fill or a shadow the shift of `--m-button-pressed-offset` read as a jerk of the icon, such as the actions in a row of `DataTable`. The press still shows through the active layer.

## [0.7.1] - 2026-11-08

### Fixed

- A popup inside a dialog opens above it every time: a `Select`, `Combobox`, `Menu` or `Popover` closed and opened again fell behind the dialog, because the layer it had raised itself to was taken for its own. `useFloating` now keeps the raise across openings.

## [0.7.0] - 2026-11-07

### Added

- Branches in `NavList` and `AppShell`: an item with `children` folds and unfolds in the sidebar, opens by itself when it holds the current page and keeps its badge while folded. In a collapsed rail or a horizontal bar the branch opens as a popover. New parts `chevron` and `children`, a nested list carries `data-depth`.

## [0.6.1] - 2026-11-07

### Fixed

- An autofilled field looks like any other field again: the primary tint and border of 0.6.0 are gone, only the browser's own fill stays hidden. The token `--m-input-border-color-autofill` is removed, `--m-input-background-autofill` follows `--m-input-background`.

## [0.6.0] - 2026-11-07

### Added

- An autofilled field gets the design of the kit: a light tint of the primary colour and a primary border, through the tokens `--m-input-background-autofill`, `--m-input-border-color-autofill` and `--m-input-autofill-shadow`.
- 20 glyphs for sign in and security: `lock`, `unlock`, `mail`, `eye`, `eyeOff`, `key`, `shield`, `shieldCheck`, `fingerprint`, `smartphone`, `message`, `qrCode`, `logIn`, `logOut`, `arrowLeft`, `arrowRight`, `refresh`, `copy`, `link`, `building`.
- Storybook: patterns of authentication, from sign in and sign up to two factors, recovery, invitations, sessions and pages of errors, with the building blocks they share.

### Changed

- A toast closes itself after 2 seconds instead of 5, an error one included.
- `ToastViewport` shows toasts at the top center by default instead of the bottom end.
- Smoother states, most visible in `material`: the hover and press layer of a button fades in instead of snapping, a press slides, fields, checkboxes, radios and pin cells fade their background, border and focus ring, and pagination, tabs, steppers, close and clear buttons, table rows and breadcrumbs fade their hover. States take `--m-motion-normal` instead of `--m-motion-fast`.

### Fixed

- A field filled by the browser's autofill keeps the colors of the field: the yellow fill and filter of the browser no longer show inside `Input`, `NumberInput`, `Textarea` and `PinInput`, Firefox included.

## [0.5.1] - 2026-11-06

### Changed

- The more button of a navigation row or tab bar opens a panel of the same links instead of a bare menu: icons, badges, the current link and the titles of groups stay, the panel opens above a tab bar and below a header, and a choice closes it. `AppShell` passes its groups, a `NavList` takes them as `groups`.
- The more button shows the sum of badges of the links it hides (a dot for text badges) and lights up like the current tab when the current link is inside.
- On a rail with labels and in a tab bar the wave of a press stays inside the pill of the icon instead of filling the whole link around it.

### Added

- `NavList` emits `select` with the chosen item, and pushes a named route of a link without `RouterLink` to `$router`.
- `--m-ripple-surface: part` sends the wave of `v-ripple` to the child marked `data-ripple-surface`.
- `@momo-framework/themes` 0.3: twenty three presets in the theme pickers of Storybook and `ThemeSwitcher`.

## [0.5.0] - 2026-11-06

### Added

- Layout primitives with gaps only from the space scale: `Stack`, `Grid` (columns by count, template or minimum width), `Container` (widths from `--m-container-*`), `Split` (an aside that moves above the content when the row gets narrow), `Spacer`, `AspectRatio`, `ScrollArea` (focusable and named once it scrolls), `VisuallyHidden`.
- Components `Card`, `ButtonGroup`, `ToggleButton`, `Accordion`, `Collapsible`, `Stat`, `NumberInput`, `Slider`, `PinInput`, `Stepper`.
- Defaults on three levels: a prop, the nearest parent (`Defaults`, `ButtonGroup`, `provideDefaults()`) and the plugin option `defaults`, then the kit (`useDefaults()`).
- A reset in the layer `momo.reset` below tokens and components, on by default and off with `reset: false` (`data-m-reset="off"` on the root).
- The scroll bar of the page and the classes `m-scrollbar`, `m-scrollbar-none`, `m-scrollbar-stable`, `m-visually-hidden`, `m-visually-hidden-focusable`.
- Tokens of the kit in `momo.tokens`: scroll bar, container widths, split, slider, indicators, sizes of the app frame, loop durations, separator and inset focus rings.
- Scales `spaces`, `controlSizes`, `containerSizes` and their types; every control size is `ControlSize`.
- `SegmentedControl` has the size `lg`.
- Words `decrease`, `increase`, `pin_digit`, `steps`, `step_complete`, `step_current`, `step_upcoming` in `en`, `ru` and `hy`.
- Tests of evenness: one height per size for every control, measured in Chromium (`Foundations/Geometry`) and read from the styles; styles use only tokens for lengths, durations, shadows and colours, only logical properties and only the layers of the kit.
- Overlays animate on GSAP through `@momo-framework/motion`, a dependency of the kit: `motion: { overlays: { dialog: 'zoom-in' } }` picks a preset per kind, `motion: false` keeps CSS transitions, `unstyled` turns animation off. The kit re-exports the API of motion.

### Changed

- Physical properties of the styles became logical ones, so the frame, tables, tabs, toasts and the timeline follow RTL without extra rules. A toast in the centre no longer shifts on an RTL page.
- Literal lengths and durations of the styles became tokens.
- Menus, popovers, selects and comboboxes fade out when they close; tooltips fade in and out.

### Fixed

- The accessibility and keyboard fixes found by the story tests: the name of `Dialog`, `aria-controls` of `Tabs` without a panel, the name of `Select`, the badge in a rail of icons, the name of `LocaleSwitcher`, the level of `Panel` titles (`level`), the state of `FullscreenButton` without `target`, hidden and disabled options in `Combobox` and `Select`, the first ArrowUp in `Combobox`.

## [0.4.0] - 2026-11-06

### Added

- Components `RadioGroup`, `SegmentedControl`, `Breadcrumbs`, `Progress`, `Popover`, `Tag`, `DescriptionList`, `Timeline`, `Divider`, `Kbd` and `Icon` with 26 glyphs (`iconNames`).
- `useConfirm()` and `ConfirmDialog`: a question that returns a promise, focus on the cancel button, `role="alertdialog"`.
- `Dialog` takes `role="alertdialog"`; `Field` names a group by its label through `labelledBy` for radios and segments.
- Words `breadcrumbs`, `remove`, `notSet`, `confirm`, `cancel` and `progress` in `en`, `ru` and `hy`.
- Storybook: every component with a playground, all its states and the list of its parts; foundations (colours, type, sizes, shadows, motion, icons), screens of a clinic CRM, presets side by side, `ThemeScope`, `useTheme`, `pt` and `unstyled`. The frame of Storybook is drawn from the tokens of Material and switches between light and dark with one button; the docs pages follow it.

### Fixed

- `Menu`, `Popover` and `Tooltip` ignored a change of `placement` after they were created; an open popup now moves to the new side.
- `Pagination` showed "21-7 of 7" when the page pointed past the end after a filter; it shows the last page. On an RTL page the range kept its order.
- `Alert` with `tone="positive"` showed the sign of information; it shows a check.
- `Dialog` put the focus on its cross; it starts on the first field of the body, else on the first action of the footer.
- The `more` icon drew dots of two pixels that were hard to see in a table row.

## [0.3.1] - 2026-11-06

### Fixed

- `DataTable` on a phone shared the width of the screen between its columns and cut every name to a few letters. The table takes a minimum width from its columns now (their width, 8rem for a column without one), and the frame scrolls sideways.

## [0.3.0] - 2026-11-06

### Changed

- Needs `@momo-framework/themes` 0.2: the default preset is `material`, presets are design languages and the components read their structure from tokens: state layers and the shadow of a hovered button, the outline of outline buttons, the focus shadow and border width of fields, the switch track and thumb, the frame and shadow of tables, the radius and shadow of dialogs, the insets of menus, the padding and selected colour of tabs, the radius, colours and edge bar of the navigation.
- Focus outlines take `focus.style` of the preset.

### Added

- Plugin options `theme` (primary, surface, density, ripple, fields over the preset), `dir` and `current`.
- `useTheme()`: `use(preset)` keeps the colours the person chose, `set({ primary, surface, density, ripple, inputVariant })`, `update(tokens)`, `state` and `get()` at runtime.
- `ThemeScope`: a preset, colours, scheme and direction for a subtree.
- `tokens(component, tree)`: tokens of one instance as inline variables.
- `vRipple` and a ripple on `Button`, `NavList`, `Menu`, `Select`, `Combobox` and `Tabs`, drawn where the theme sets `--m-ripple: on` and off under reduced motion.
- RTL: popups mirror their placement, `Dialog` takes `position="end"` and `"start"`, the switch thumb, the drawer of `AppShell` and the arrows of `Pagination` follow the direction, table cells isolate their text and `Input` of type tel, email, url and number stays left to right.
- Storybook (`pnpm run storybook`) with a toolbar for preset, primary, surface, density, ripple, fields, scheme and direction, the a11y panel on axe, and a build published to GitLab Pages.

## [0.2.2] - 2026-11-05

### Fixed

- A `Select`, `Menu`, `Combobox` or `Tooltip` inside a `Dialog` or a side panel opened under it: the popup leaves through Teleport and kept the dropdown layer. It now takes the layer above the highest one around its trigger.

## [0.2.1] - 2026-11-05

### Fixed

- `AppShell` styled every `data-part="header"` inside the page as its own header: a `DataTable` in the shell lost its layout. The rules of `AppShell` and `NavList` reach only their own parts now, and a test keeps it so.

## [0.2.0] - 2026-11-05

### Added

- `AppShell`: the frame of a work app. The sidebar collapses to icons with `v-model:collapsed` and becomes a drawer below `breakpoint` (1024 px) with a menu button in the header, a backdrop, Escape and the focus given back. Slots `brand`, `sidebar`, `footer`, `header` and the page.
- `NavList`: the links of the sidebar. An item with `to` renders through `RouterLink` of vue-router or Nuxt and takes its active state, `exact` for the exact route only; `href` and `onSelect` without a router. Badges for things waiting, the label as a tooltip and `aria-label` when the sidebar is collapsed, the drawer closes after a link.
- `Combobox`: a field that suggests as you type. It emits `search` after a pause (`debounce`, 200 ms) from `minLength` characters, the app answers with `options`; arrows skip disabled options, Enter picks, Escape clears. The ARIA combobox pattern, a spinner while `loading`.
- `useShell()` for components inside an `AppShell`.
- `Tooltip` takes `disabled`: it stays in the tree and says nothing.
- Locale lines `navigation`, `openMenu`, `collapse`, `expand`, `typeMore` in en, ru and hy.

## [0.1.2] - 2026-11-04

### Fixed

- The select-all checkbox of `DataTable` sits on the middle line of the header like the boxes of the rows.
- A table cell with a button, a menu, a checkbox or a switch is no longer cut with an ellipsis when the control is wider than the column.
- Initials of a small `Avatar` are at least 11 px.

## [0.1.1] - 2026-11-04

### Fixed

- `applyPreset()` puts its style last in `<head>`, so a preset switched at runtime wins over the tokens a build (the Nuxt module) already put on the page. Rules of the app outside layers still win over both.

## [0.1.0] - 2026-11-04

### Added

- Plugin with a preset, styled or unstyled mode, global pass-through, locale and component prefix.
- `usePart()`: `data-scope`, `data-part` and state attributes on every part, global and local `pt` merged.
- Components: `Alert`, `Avatar`, `Badge`, `Button`, `Checkbox`, `DataTable`, `Dialog`, `EmptyState`, `Field`, `Input`, `Menu`, `Pagination`, `Panel`, `Select`, `Skeleton`, `Spinner`, `Switch`, `Tabs`, `Textarea`, `ToastViewport`, `Tooltip`.
- Composables: `useToast`, `useColorMode`, `useField`, `useFloating`, `useDismiss`, `useFocusTrap`, `useScrollLock`.
- `styles.css` in the `momo.components` layer, reading only tokens that the presets define.
- Locales `en`, `ru`, `hy`.
