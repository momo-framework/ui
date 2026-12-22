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
  <b>Vue-компоненты Momo UI для веб-приложений.</b><br/>
  Со стилями из токенов @momo-framework/themes или без стилей с pass-through под любой CSS.
</div>

<div align="center">
  <a href="README.md">🇬🇧 English</a> · 🇷🇺 Русский · <a href="README.hy.md">🇦🇲 Հայերեն</a>
</div>

---

## Содержание

- [Возможности](#возможности)
- [Зачем](#зачем)
- [Требования](#требования)
- [Быстрый старт](#быстрый-старт)
- [Компоненты](#компоненты)
- [Настройка](#настройка)
- [Скилл для ИИ-агентов](#скилл-для-ии-агентов)
- [Разработка](#разработка)
- [Статус](#статус)
- [Лицензия](#лицензия)

---

## Возможности

- 89 компонентов, регистрируются как `M<Name>`: `MButton`, `MDataTable`,
  `MField`
- В режиме со стилями `styles.css` рисует каждый компонент из токенов
- `unstyled: true` оставляет поведение, ARIA и клавиатуру, а внешний вид
  рисует приложение
- `pt` на каждой части принимает атрибуты, строку классов или функцию от
  состояния, в плагине и у экземпляра
- У каждой части есть `data-scope`, `data-part` и состояние, например
  `data-open` или `data-invalid`
- Клавиатура и ARIA по шаблонам WAI-ARIA для listbox, меню, вкладок, диалога
  и переключателя
- Диалог держит фокус внутри, делает страницу за собой `inert` и возвращает
  фокус после закрытия
- Диалоги, меню, поповеры, подсказки и тосты открываются в top layer
  браузера, выше любого `z-index` приложения
- `virtual` у `DataTable`, `Select`, `Tree` и `Combobox` рисует только видимые
  строки и ещё по 6 с каждой стороны
- `Form` проверяет каждое `Field` перед отправкой и переводит фокус на первую
  ошибку
- Попапы стоят с фиксированным позиционированием и переворотом, поэтому
  `overflow: hidden` таблицы не обрезает меню
- 23 пресета `@momo-framework/themes`, по умолчанию `material`
- `useTheme()` меняет пресет, цвета или любой токен на лету
- `ThemeScope` даёт части страницы свой пресет и схему
- Тексты интерфейса на английском, русском и армянском, через vue-i18n, если
  он есть в приложении
- RTL через `dir: 'rtl'`: логические свойства, отзеркаленные меню, телефоны и
  числа остаются слева направо
- Оверлеи анимирует сам браузер через `@momo-framework/motion`, GSAP
  загружается только для пресета, которому он нужен.
- Значения по умолчанию на трёх уровнях: проп, ближайший `<MDefaults>`,
  плагин
- У каждого контрола одна высота на размер, тесты меряют её в Chromium
- Storybook со всеми компонентами на
  [momo-framework.github.io/ui](https://momo-framework.github.io/ui/)

## Зачем

Большая часть экранов приложения состоит из таблиц, форм и диалогов, будь
то CRM, админка, страница записи или личный кабинет, и это самые трудные места:
клавиатура в списке, фокус после закрытия диалога, меню, обрезанное
прокручиваемой таблицей, кнопка загрузки, которая прыгает. Обёртка над
универсальным китом означает борьбу с его стилями под каждого клиента. Здесь
поведение и внешний вид разделены на слои. Поведение и доступность одинаковы
в каждом приложении, внешний вид задают токены или собственный CSS
приложения через `pt`.

## Требования

- Vue 3.5 или новее, единственная peer-зависимость
- Сборщик, который читает ESM и импорт CSS, например Vite
- Node 22.0 или новее там, где страницы рисует сервер. Разработка самого кита
  идёт на Node 24, на той же версии, что и CI
- Приложения на Nuxt ставят
  [`@momo-framework/nuxt`](https://github.com/momo-framework/ui-nuxt) вместо
  плагина ниже

## Быстрый старт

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

`@momo-framework/ui/all` регистрирует все компоненты как `M<Name>`. Приложение
с несколькими компонентами берёт плагин из корня, 10,1 КБ gzip, и импортирует
компоненты по имени:

```ts
import MomoUI, { Button, Dialog } from '@momo-framework/ui'
```

Остальные входы:

- **`@momo-framework/ui/conversation`.** `Message`, `MessageGroup`,
  `ConversationItem`, `DateDivider` со своим `conversation.css`
- **`@momo-framework/ui/dates`, `/times`, `/rules`.** Даты, время и правила
  форм без Vue, подходят и для сервера
- **`@momo-framework/ui/vitals`.** Измеряет у посетителей, как быстро
  приложение отвечает на клик и клавишу, без значений полей
- **`@momo-framework/ui/catalog`.** Список компонентов для сборщика

Без стилей, с любым CSS-фреймворком:

```ts
app.use(MomoUI, {
  unstyled: true,
  pt: {
    button: { root: ({ state }) => ['inline-flex h-9 items-center rounded px-3', state.variant === 'solid' && 'bg-teal-700 text-white'] },
  },
})
```

## Компоненты

- **Действия.** `Actions`, `Button`, `ButtonGroup`, `ToggleButton`, `Menu`,
  `SegmentedControl`, `CommandPalette`, `FullscreenButton`
- **Формы.** `Field`, `Input`, `Textarea`, `PasswordInput`, `Select`,
  `Combobox`, `TagsInput`, `Checkbox`, `RadioGroup`, `Switch`, `NumberInput`,
  `Slider`, `PinInput`, `Rating`, `ColorPicker`, `FileUpload`
- **Даты и время.** `Calendar`, `DatePicker`, `TimePicker`,
  `TimeRangePicker`, `Clock`
- **Данные.** `DataTable`, `SelectionBar`, `Pagination`, `List`, `Tree`,
  `DescriptionList`, `Timeline`, `Stat`, `Stepper`, `Tabs`, `Accordion`,
  `Collapsible`
- **Сообщения.** `Message`, `MessageGroup`, `ConversationItem`, `DateDivider`
- **Обратная связь.** `Alert`, `ToastViewport`, `ConfirmDialog`, `Progress`,
  `Spinner`, `Skeleton`, `EmptyState`, `Badge`, `Tag`, `Kbd`
- **Каркас приложения.** `AppShell`, `NavList`, `NavigationSwitcher`,
  `Breadcrumbs`, `LocaleSwitcher`, `ThemeSwitcher`
- **Раскладка.** `Stack`, `Grid`, `Container`, `Split`, `Spacer`, `Divider`,
  `AspectRatio`, `ScrollArea`, `VisuallyHidden`
- **Поверхности и оверлеи.** `Card`, `Panel`, `Dialog`, `Popover`, `Tooltip`,
  `Carousel`, `Avatar`, `Icon`
- **Контекст.** `Defaults`, `ThemeScope`, `Motion`, `MotionGroup`

Пропсы, слоты и части каждого компонента есть в Storybook и в скилле ниже.
Компоненты с большой собственной библиотекой живут в отдельных пакетах, у
каждого свой Storybook:
[`@momo-framework/phone`](https://github.com/momo-framework/ui-phone) для
`PhoneInput`,
[`@momo-framework/media`](https://github.com/momo-framework/ui-media) для
`ImageField` и `ImageEditor`,
[`@momo-framework/maps`](https://github.com/momo-framework/ui-maps) для `Map`
и `LocationInput`,
[`@momo-framework/charts`](https://github.com/momo-framework/ui-charts) для
графиков и
[`@momo-framework/qrcode`](https://github.com/momo-framework/ui-qrcode) для
`QrCode`.

## Настройка

Опции `app.use(MomoUI, options)`:

- **`preset`, `theme`.** Пресет `@momo-framework/themes` и его primary,
  surface, плотность, ripple и вариант полей
- **`unstyled`, `pt`, `ptOptions`.** Без стилей кита, и pass-through по
  частям
- **`locale`, `i18n`, `messages`.** Язык, экземпляр vue-i18n или `false` для
  встроенного переводчика и свои слова
- **`timeZone`.** Часовой пояс для сегодняшнего дня в `Calendar`, например
  `Asia/Yerevan`: сервер и браузер отмечают один день
- **`dir`.** `ltr` или `rtl`
- **`colorMode`.** Внешний источник светлой или тёмной схемы, например cookie
  в Nuxt
- **`defaults`.** Пропсы по компонентам, например
  `{ Button: { variant: 'outline' } }`
- **`motion`.** Пресет для каждого оверлея, или `false` для CSS-переходов.
  Пресетам вроде `pop` и директиве `v-reveal` нужны `gsap` в приложении и
  `engine: gsapEngine()` из `@momo-framework/motion/gsap`
- **`reset`.** `false` выключает reset кита в слое `momo.reset`
- **`icons`.** Коллекции иконок сверх 39 встроенных иконок Lucide, например
  `@iconify-json/lucide`. `fallbackToApi: true` грузит незнакомое имя из API
  Iconify, по умолчанию выключено
- **`prefix`.** Только в `@momo-framework/ui/all`: префикс компонентов, по
  умолчанию `M`

Приложение с несколькими компонентами может взять стили только этих
компонентов. `Button` со своим спиннером весит 3,5 КБ gzip, весь `styles.css`
весит 22,6 КБ:

```ts
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { momoStyles } from '@momo-framework/ui/styles'

export default defineConfig({
  plugins: [vue(), momoStyles({ components: ['Button', 'Dialog'] })],
})
```

Импортируется `virtual:momo-ui/styles.css` вместо
`@momo-framework/ui/styles.css`. Компоненты внутри названных добавляются сами,
порядок имён на результат не влияет. Без Vite `stylesFor(['Button'])`
возвращает текст.

## Скилл для ИИ-агентов

Пакет поставляет скилл `momo-ui` для Claude Code, Codex, Cursor и других
агентов, которые читают формат [Agent Skills](https://agentskills.io/specification):
правила кита, шаблоны раскладки и форм и страницу на каждый компонент с его
пропсами, событиями, слотами, частями и типами. Установщик копирует и скиллы
`@momo-framework/phone`, `charts`, `maps`, `media`, `qrcode` и `motion`, если
они установлены.

```bash
pnpm exec momo-ui-skills            # copies the skill of every @momo-framework package to .claude/skills
pnpm exec momo-ui-skills --agents   # also to .agents/skills
pnpm exec momo-ui-skills --force    # replaces files you changed, a copy goes to .momo-ui-skills
pnpm exec momo-ui-skills --list     # prints the skills it would copy
pnpm exec momo-ui-skills build      # in a package: builds skills/<skill> into dist/skills/<skill>
```

После обновления команду запускают снова. Скилл лежит в npm-архиве в
`dist/skills/momo-ui`, поэтому его находит и `npx skills-npm`. Часть страницы
с API генерируется из кода при сборке. Заметка компонента пишется вручную
рядом с ним, в `src/components/<Name>.md`, и сборка останавливается, если у
компонента нет заметки. Правила для всех пакетов в
[SKILLS-STYLE.md](https://gitlab.com/anidzen/design-assets/-/raw/main/SKILLS-STYLE.md).

## Разработка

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

`pnpm run test` гоняет unit-тесты в happy-dom и каждую историю в Chromium с
axe, затем падает при покрытии строк, веток и функций ниже 100%.
`pnpm run visual` сравнивает 12 снимков `material`, `carbon` и `fluent` в
светлой и тёмной схеме и снимок каждой из 255 историй в `material`, светлой и
тёмной схеме, с `test/visual/__screenshots__`. История выходит из снимков через
`parameters: { visual: false }`. `pnpm run engines` проверяет полосы прокрутки,
таблицы, плавающие слои и области темы в Firefox и WebKit. CI запускает `lint`,
`typecheck`, `types`, `size`, `test`, `visual` и `engines` на каждый pull
request и push в `main`. Workflow Visual references заново снимает экраны в CI после
задуманной смены вида.

`pnpm run types` ещё сравнивает публичный API с `api.txt`: входы, пропсы,
события, слоты, части и токены. `pnpm run api` записывает файл заново.

`pnpm run integration` берёт десять пакетов Momo UI на коммитах из
`integration/repos.json`, упаковывает их и собирает из архивов приложение на
Vue и приложение на Nuxt: переход с версий из npm на новые, возврат обратно, а
на Vue ещё и сборка с самым старым китом, который принимают расширения.
`--source ..` берёт коммиты из соседних папок, `node integration/pin.mjs ..`
записывает их коммиты в файл.

`pnpm run bench:ssr` замеряет отрисовку на сервере, `--compare <файл>`
сравнивает её с прошлым прогоном. `pnpm run bench:browser` пишет в `.bench`,
какие файлы и когда загружает страница, время ответа на клик и клавишу при
замедленном процессоре, прокрутку 100 000 записей и память после 100 открытий
диалога, графика, карты и редактора изображений. Результаты версий лежат в
`bench/results`.

## Статус

0.22, поддерживается. Изменения по версиям в [CHANGELOG.md](CHANGELOG.md).
Публичный API: плагин и его опции, компоненты с пропсами, слотами и частями
`pt`, и экспорты входов из `package.json`. Решения по внешнему виду в
[DESIGN.md](DESIGN.md).

## Лицензия

[AGPL-3.0-or-later](LICENSE).
---

<div align="center">
  <sub>© 2024 - 2026 Anidzen Labs. Innovation through simplicity.</sub><br/>
  <sub>Built by <a href="https://vahe-sargsyan.com/">w33bvGL</a></sub>
</div>
