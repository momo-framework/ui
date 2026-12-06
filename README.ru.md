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
  <b>Vue-компоненты Momo UI для CRM и рабочих интерфейсов.</b><br/>
  Со стилями из токенов @momo-framework/themes или без стилей с pass-through под любой CSS.
</div>

<div align="center">
  <a href="README.md">🇬🇧 English</a> · 🇷🇺 Русский · <a href="README.hy.md">🇦🇲 Հայերեն</a>
</div>

---

## Возможности

- Два режима: со стилями, где `styles.css` рисует каждый компонент из токенов, и `unstyled`, где у компонентов остаются поведение, ARIA и клавиатура, а рисует приложение
- Pass-through на каждой части: `pt` принимает атрибуты, строку классов или функцию от состояния, глобально в плагине и у экземпляра; классы и обработчики сливаются
- У каждой части есть `data-scope`, `data-part` и состояние (`data-open`, `data-selected`, `data-invalid`), так что CSS, тесты и аналитика читают один источник
- Клавиатура и ARIA по шаблонам WAI-ARIA: combobox и listbox, меню, вкладки, модальный диалог с ловушкой фокуса и возвратом фокуса, переключатель, сортируемые заголовки таблицы
- Попапы стоят с фиксированным позиционированием и переворотом, поэтому меню внутри таблицы или диалога не обрезается `overflow: hidden`
- Тексты компонентов на английском, русском и армянском лежат сообщениями vue-i18n под ключом `momo`: если в приложении есть vue-i18n, кит говорит через него, без него те же файлы читает маленький встроенный переводчик
- Зависимости в рантайме: Vue, токены и motion (GSAP, Lenis); ESM с tree-shaking и типами
- Двадцать три пресета `@momo-framework/themes` (`material` по умолчанию, `aura`, `lara`, `nora`, `fluent`, `carbon`, `ant`, `cupertino`, `primer`, `geist`, `polaris`, `spectrum`, `lightning`, `clarity`, `fiori`, `bootstrap`, `mantine`, `chakra`, `soft`, `paper`, `brutal`, `terminal`, `classic`), primary, surface, плотность, ripple и залитые поля выбираются отдельно: `app.use(MomoUI, { preset: carbon, theme: { primary: 'teal' } })`
- `useTheme()` меняет пресет, цвета или любой токен на лету, `ThemeScope` даёт части страницы свой пресет, цвета и схему, `tokens('switch', {...})` переопределяет токены одного экземпляра через `style`
- Ripple от указателя на кнопках, пунктах меню, вариантах списка, вкладках и навигации, где тема его включает
- RTL: везде логические свойства, меню и подсказки отзеркаливаются, боковые панели и выдвижное меню выезжают с конца строки, стрелки поворачиваются, телефоны и числа остаются слева направо; `dir: 'rtl'` в плагине
- Оверлеи анимируются на GSAP через `@momo-framework/motion`, зависимость кита: у диалогов, меню, поповеров, списков, подсказок и тостов свой пресет (`motion: { overlays: { dialog: 'zoom-in' } }`), `motion: false` возвращает CSS-переходы, `unstyled` выключает анимации. Кит реэкспортирует весь API motion: `Motion`, `MotionGroup`, `v-reveal`, `useSmoothScroll` и остальное
- Свой reset в слое `momo.reset` ниже всего остального: `box-sizing`, без отступов по умолчанию, поля форм наследуют шрифт, медиа не вылезают за край, `[hidden]` всегда прячет, сбалансированные заголовки, кольцо фокуса из токенов, `interpolate-size`, «уменьшить движение». Контуры фокуса и клики по отключённым контролам он не трогает. `reset: false` выключает его
- Полоса прокрутки страницы и `.m-scrollbar` из токенов во всех движках, `.m-scrollbar-none` и `.m-scrollbar-stable`
- Значения по умолчанию на трёх уровнях: проп, ближайший родитель (`<Defaults :values="{ Button: { size: 'sm' } }">`, `ButtonGroup`) и плагин (`defaults: { Button: { variant: 'outline' } }`), затем кит
- Ровность держат тесты: у всех контролов (кнопка, поле, список, число, сегменты, ячейки кода) одна высота на размер, это меряется в Chromium; стили берут длины, длительности, тени и цвета только из токенов, используют только логические свойства и лежат в слоях кита
- Storybook на [momo-framework.github.io/ui](https://momo-framework.github.io/ui/): каждый компонент с песочницей, состояниями и частями, экраны CRM клиники, панель пресета, primary, surface, плотности, ripple, полей, схемы, направления и языка, axe во вкладке a11y и рамка из токенов со светлой и тёмной темой

## Компоненты

- **Действия.** `Button` (solid, soft, outline, ghost, link; шесть тонов; при загрузке держит ширину), `ButtonGroup`, `ToggleButton`, `Menu`, `SegmentedControl`
- **Формы.** `Field` (подпись, подсказка и ошибка связаны с полем по id), `Input` со слотами слева и справа, `Textarea` с автовысотой, `PasswordInput` (показать и скрыть, Caps Lock, надёжность и правила), `Select` (один, несколько, поиск, группы, описания, переход по буквам), `Combobox` с подсказками с сервера по мере ввода, `Checkbox` с промежуточным состоянием и моделью-массивом, `RadioGroup` с описаниями, `Switch`, `NumberInput` (spinbutton, читает числа по языку страницы), `Slider`, `PinInput` для одноразовых кодов
- **Данные.** `DataTable` (сортировка у себя или на сервере, выбор строк, липкий заголовок, плотность, строки-скелеты, слоты ячеек, строки открываются по Enter), `SelectionBar` для действий над выбранным, `Pagination`, `Tabs` со счётчиками, `DescriptionList`, `Timeline`, `Stat`, `Stepper`, `Accordion` и `Collapsible`
- **Отклик.** `Alert`, `ToastViewport` с `useToast()`, `ConfirmDialog` с `useConfirm()`, `Progress`, `Spinner`, `Skeleton`, `EmptyState`, `Badge`, `Tag`, `QrCode`
- **Каркас приложения.** `AppShell` (навигация слева, справа, сверху или снизу; место выбирает приложение или человек через `NavigationSwitcher`, `persist` запоминает выбор, навигация перелетает к новому краю; боковое меню сворачивается в рейл Material 3 с подписями или в одни иконки; `reveal` прячет её, пока курсор не дойдёт до края или пока страница листается вниз), `NavList` (ссылки vue-router или Nuxt со своим активным состоянием, счётчики, подсказки в свёрнутом меню), `Breadcrumbs`
- **Раскладка.** `Stack`, `Grid` (колонки числом, шаблоном или минимальной шириной), `Container`, `Split`, `Spacer`, `AspectRatio`, `ScrollArea`, `VisuallyHidden`; зазоры и поля только из шкалы отступов (`none`, от `xxs` до `xxl`)
- **Поверхности и слои.** `Card` (медиа, действия, подвал, outlined, elevated или filled), `Panel`, `Dialog` (по центру или боковой панелью с `position="end"`), `Tooltip`, `Avatar`

## Зачем

CRM живёт в таблицах, формах и диалогах, и именно их сложнее всего сделать правильно: клавиатура в списке, фокус после закрытия диалога, меню, обрезанное прокручиваемой таблицей, кнопка загрузки, которая прыгает. Обёртка над общим китом означает борьбу с его стилями для каждого заказчика. Здесь поведение и внешний вид разделены: поведение и доступность одинаковые у всех приложений, внешний вид даёт токены или собственный CSS приложения через `pt`.

## Быстрый старт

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

## Скилл для ИИ-агентов

В пакете есть скилл для Claude Code и других агентов, которые читают `.claude/skills`: правила кита, раскладка и формы, и файл на каждый компонент с пропсами, событиями, слотами, частями и типами.

```bash
pnpm exec momo-ui-skills
```

Команда кладёт скилл в `.claude/skills/momo-ui` проекта. После обновления кита её запускают ещё раз. `--list` печатает содержимое.

Справочная часть файла компонента собирается из кода при сборке. Заметки пишутся руками в `skills/momo-ui/notes/<Name>.md`, и тест падает, если у компонента нет заметки.

## Разработка

```bash
pnpm install
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run storybook
pnpm run build
```

`pnpm run test` запускает unit-тесты в happy-dom и каждую историю в Chromium с проверкой axe (`@storybook/addon-vitest`, `@storybook/addon-a11y`) и падает, если покрытие строк, веток или функций ниже 100%. Браузер ставится один раз: `pnpm exec playwright install chromium`.

## Статус

0.5, поддерживается. Публичный API: плагин и его настройки, компоненты с их пропсами, слотами и частями `pt`, `usePart`, `useDefaults`, `provideDefaults`, `useToast`, `useConfirm`, `useShell`, `useColorMode`, `useTheme`, `tokens`, `vRipple`, `useField`, `useFloating`, `useDismiss`, `useFocusTrap`, `useScrollLock`, шкалы `spaces`, `controlSizes`, `containerSizes`, локали и API `@momo-framework/motion`. Решения по внешнему виду в [DESIGN.md](DESIGN.md).

## Лицензия

[AGPL-3.0-or-later](LICENSE).

---

<div align="center">
  <sub>© 2024 - 2026 Anidzen Labs. Innovation through simplicity.</sub><br/>
  <sub>Built by <a href="https://anidzen.com">anidzen.com</a> and <a href="https://vahe-sargsyan.com/">w33bvGL</a></sub>
</div>
