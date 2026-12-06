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
  <b>Momo UI-ի Vue կոմպոնենտները CRM-ի և աշխատանքային ինտերֆեյսների համար։</b><br/>
  Ոճավորված @momo-framework/themes-ի թոքեններով կամ առանց ոճերի՝ pass-through-ով ցանկացած CSS-ի համար։
</div>

<div align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.ru.md">🇷🇺 Русский</a> · 🇦🇲 Հայերեն
</div>

---

## Հնարավորություններ

- Երկու ռեժիմ՝ ոճավորված, որտեղ `styles.css`-ը նկարում է յուրաքանչյուր կոմպոնենտ թոքեններից, և `unstyled`, որտեղ կոմպոնենտները պահում են վարքը, ARIA-ն և ստեղնաշարը, իսկ նկարում է հավելվածը
- Pass-through յուրաքանչյուր մասի վրա․ `pt`-ն ընդունում է ատրիբուտներ, դասերի տող կամ վիճակից կախված ֆունկցիա՝ գլոբալ պլագինում և առանձին օրինակում․ դասերը և մշակիչները միաձուլվում են
- Յուրաքանչյուր մաս ունի `data-scope`, `data-part` և վիճակ (`data-open`, `data-selected`, `data-invalid`), ուստի CSS-ը, թեստերը և անալիտիկան կարդում են մեկ աղբյուր
- Ստեղնաշար և ARIA ըստ WAI-ARIA օրինաչափությունների՝ combobox և listbox, մենյու, ներդիրներ, մոդալ երկխոսություն ֆոկուսի թակարդով և ֆոկուսի վերադարձով, փոխանջատիչ, դասավորվող աղյուսակի վերնագրեր
- Թռուցիկներն ունեն ֆիքսված դիրքավորում և շրջում, ուստի աղյուսակի կամ երկխոսության ներսում մենյուն չի կտրվում `overflow: hidden`-ով
- Կոմպոնենտների տեքստերը անգլերեն, ռուսերեն և հայերեն vue-i18n հաղորդագրություններ են `momo` բանալու տակ. եթե հավելվածում կա vue-i18n, կիտը խոսում է դրա միջոցով, առանց դրա նույն ֆայլերը կարդում է ներկառուցված փոքր թարգմանիչը
- Կախվածություններ աշխատանքի ժամանակ՝ Vue, տոկենները և motion-ը (GSAP, Lenis). ESM tree-shaking-ով և տիպերով
- `@momo-framework/themes`-ի քսաներեք պրեսեթ (`material` լռելյայն, `aura`, `lara`, `nora`, `fluent`, `carbon`, `ant`, `cupertino`, `primer`, `geist`, `polaris`, `spectrum`, `lightning`, `clarity`, `fiori`, `bootstrap`, `mantine`, `chakra`, `soft`, `paper`, `brutal`, `terminal`, `classic`), primary-ն, surface-ը, խտությունը, ripple-ը և լցված դաշտերը ընտրվում են առանձին․ `app.use(MomoUI, { preset: carbon, theme: { primary: 'teal' } })`
- `useTheme()`-ը փոխում է պրեսեթը, գույները կամ ցանկացած տոկեն ընթացքում, `ThemeScope`-ը էջի մի մասին տալիս է իր պրեսեթը, գույներն ու սխեման, `tokens('switch', {...})`-ը վերասահմանում է մեկ օրինակի տոկենները `style`-ի միջոցով
- Ripple ցուցիչից՝ կոճակների, մենյուի կետերի, ցանկի տարբերակների, ներդիրների և նավիգացիայի վրա, որտեղ թեման այն միացնում է
- RTL․ ամենուր տրամաբանական հատկություններ, մենյուներն ու հուշումները հայելային են, կողային վահանակները դուրս են գալիս տողի վերջից, սլաքները շրջվում են, հեռախոսներն ու թվերը մնում են ձախից աջ․ `dir: 'rtl'` պլագինում
- Օվերլեյներն անիմացվում են GSAP-ով `@momo-framework/motion`-ի միջոցով, որը կիտի կախվածությունն է. երկխոսությունները, մենյուները, պոպովերները, ցուցակները, հուշումներն ու թոսթերը ունեն իրենց պրեսեթը (`motion: { overlays: { dialog: 'zoom-in' } }`), `motion: false`-ը վերադարձնում է CSS անցումները, `unstyled`-ն անջատում է անիմացիաները։ Կիտը վերաարտահանում է motion-ի ամբողջ API-ն՝ `Motion`, `MotionGroup`, `v-reveal`, `useSmoothScroll` և մնացածը
- Սեփական reset `momo.reset` շերտում՝ մնացած ամեն ինչից ցածր. `box-sizing`, առանց լռելյայն լուսանցքների, ձևերի դաշտերը ժառանգում են տառատեսակը, մեդիան դուրս չի գալիս եզրից, `[hidden]`-ը միշտ թաքցնում է, հավասարակշռված վերնագրեր, ֆոկուսի օղակ տոկեններից, `interpolate-size`, «նվազեցնել շարժումը»։ Ֆոկուսի եզրագծերին և անջատված կոնտրոլների սեղմումներին չի դիպչում։ `reset: false`-ն անջատում է այն
- Էջի և `.m-scrollbar`-ի ոլորման գոտին տոկեններից բոլոր շարժիչներում, `.m-scrollbar-none` և `.m-scrollbar-stable`
- Լռելյայն արժեքներ երեք մակարդակում՝ prop, մոտակա ծնող (`<Defaults :values="{ Button: { size: 'sm' } }">`, `ButtonGroup`) և պլագին (`defaults: { Button: { variant: 'outline' } }`), հետո կիտը
- Հարթությունը պահում են թեստերը. բոլոր կոնտրոլները (կոճակ, դաշտ, ցուցակ, թիվ, սեգմենտներ, կոդի բջիջներ) ունեն մեկ բարձրություն ամեն չափի համար, որը չափվում է Chromium-ում. ոճերը երկարությունները, տևողությունները, ստվերներն ու գույները վերցնում են միայն տոկեններից, օգտագործում են միայն տրամաբանական հատկություններ և մնում են կիտի շերտերում
- Storybook [momo-framework.github.io/ui](https://momo-framework.github.io/ui/) հասցեում՝ յուրաքանչյուր կոմպոնենտ իր ավազարկղով, վիճակներով և մասերով, կլինիկայի CRM-ի էկրաններ, պրեսեթի, primary-ի, surface-ի, խտության, ripple-ի, դաշտերի, սխեմայի, ուղղության և լեզվի վահանակ, axe a11y ներդիրում և թոքեններից շրջանակ՝ լուսավոր և մուգ թեմայով

## Կոմպոնենտներ

- **Գործողություններ.** `Button` (solid, soft, outline, ghost, link; վեց տոն; բեռնման ժամանակ պահում է լայնությունը), `ButtonGroup`, `ToggleButton`, `Menu`, `SegmentedControl`
- **Ձևեր.** `Field` (պիտակը, հուշումը և սխալը կապված են դաշտին id-ով), `Input` ձախ և աջ սլոթերով, `Textarea` ավտոբարձրությամբ, `PasswordInput` (ցույց տալ և թաքցնել, Caps Lock, հուսալիություն և կանոններ), `Select` (մեկ, մի քանի, որոնում, խմբեր, նկարագրություններ, անցում ըստ տառերի), `Combobox`, որը մուտքագրելիս առաջարկում է սերվերից, `Checkbox` միջանկյալ վիճակով և զանգված-մոդելով, `RadioGroup` նկարագրություններով, `Switch`, `NumberInput` (spinbutton, կարդում է թվերն ըստ էջի լեզվի), `Slider`, `PinInput` միանգամյա կոդերի համար
- **Տվյալներ.** `DataTable` (դասավորում տեղում կամ սերվերում, տողերի ընտրություն, կպչուն վերնագիր, խտություն, կմախք-տողեր, բջիջների սլոթեր, տողերը բացվում են Enter-ով), `SelectionBar` ընտրվածի հետ գործողությունների համար, `Pagination`, `Tabs` հաշվիչներով, `DescriptionList`, `Timeline`, `Stat`, `Stepper`, `Accordion` և `Collapsible`
- **Արձագանք.** `Alert`, `ToastViewport` `useToast()`-ով, `ConfirmDialog` `useConfirm()`-ով, `Progress`, `Spinner`, `Skeleton`, `EmptyState`, `Badge`, `Tag`, `QrCode`
- **Հավելվածի շրջանակ.** `AppShell` (նավիգացիան սկզբում, վերջում, վերևում կամ ներքևում. տեղը ընտրում է հավելվածը կամ մարդը `NavigationSwitcher`-ով, `persist`-ը հիշում է ընտրությունը, նավիգացիան թռչում է նոր եզր. կողային ընտրացանկը ծալվում է Material 3 ռելսի՝ ստորագրություններով կամ միայն պատկերակներով. `reveal`-ը թաքցնում է այն, մինչև կուրսորը հասնի եզրին կամ մինչ էջը ոլորվում է ներքև), `NavList` (vue-router-ի կամ Nuxt-ի հղումներ իրենց ակտիվ վիճակով, հաշվիչներ, հուշումներ ծալված ընտրացանկում), `Breadcrumbs`
- **Դասավորություն.** `Stack`, `Grid` (սյուներ թվով, ձևանմուշով կամ նվազագույն լայնությամբ), `Container`, `Split`, `Spacer`, `AspectRatio`, `ScrollArea`, `VisuallyHidden`. բացերը և լուսանցքները միայն տարածության սանդղակից (`none`, `xxs`-ից `xxl`)
- **Մակերեսներ և շերտեր.** `Card` (մեդիա, գործողություններ, ստորոտ, outlined, elevated կամ filled), `Panel`, `Dialog` (կենտրոնում կամ կողային վահանակով `position="end"`), `Tooltip`, `Avatar`

## Ինչու

CRM-ն ապրում է աղյուսակներում, ձևերում և երկխոսություններում, և հենց դրանք են ամենադժվարը ճիշտ անել․ ստեղնաշարը ցուցակում, ֆոկուսը երկխոսությունը փակելուց հետո, ոլորվող աղյուսակով կտրված մենյուն, ցատկող բեռնման կոճակը։ Ընդհանուր կիտի վրա փաթաթանը նշանակում է պայքար նրա ոճերի դեմ յուրաքանչյուր պատվիրատուի համար։ Այստեղ վարքը և տեսքը առանձնացված են․ վարքը և մատչելիությունը նույնն են բոլոր հավելվածների համար, տեսքը տալիս են թոքենները կամ հավելվածի սեփական CSS-ը `pt`-ի միջոցով։

## Արագ մեկնարկ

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

## Սքիլ ԱԲ գործակալների համար

Փաթեթում կա սքիլ Claude Code-ի և այլ գործակալների համար, որոնք կարդում են `.claude/skills`. հավաքածուի կանոնները, դասավորությունն ու ձևերը, և ամեն բաղադրիչի համար ֆայլ՝ իր props-ով, իրադարձություններով, slot-երով, մասերով և տիպերով։

```bash
pnpm exec momo-ui-skills
```

Հրամանը սքիլը դնում է նախագծի `.claude/skills/momo-ui`։ Հավաքածուն թարմացնելուց հետո այն կրկին են գործարկում։ `--list`-ը տպում է բովանդակությունը։

Բաղադրիչի ֆայլի տեղեկատու մասը հավաքվում է կոդից build-ի ժամանակ։ Նշումները գրվում են ձեռքով `skills/momo-ui/notes/<Name>.md`-ում, և թեստը ձախողվում է, եթե բաղադրիչը նշում չունի։

## Մշակում

```bash
pnpm install
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run storybook
pnpm run build
```

`pnpm run test`-ը աշխատեցնում է unit թեստերը happy-dom-ում և յուրաքանչյուր պատմություն Chromium-ում axe ստուգումով (`@storybook/addon-vitest`, `@storybook/addon-a11y`) և ձախողվում է, եթե տողերի, ճյուղերի կամ ֆունկցիաների ծածկույթը 100%-ից ցածր է։ Բրաուզերը տեղադրվում է մեկ անգամ՝ `pnpm exec playwright install chromium`։

## Կարգավիճակ

0.5, աջակցվում է։ Հանրային API՝ պլագինը և դրա կարգավորումները, կոմպոնենտները իրենց props-ներով, սլոթերով և `pt` մասերով, `usePart`, `useDefaults`, `provideDefaults`, `useToast`, `useConfirm`, `useShell`, `useColorMode`, `useTheme`, `tokens`, `vRipple`, `useField`, `useFloating`, `useDismiss`, `useFocusTrap`, `useScrollLock`, `spaces`, `controlSizes`, `containerSizes` սանդղակները, լոկալները և `@momo-framework/motion`-ի API-ն։ Տեսքի որոշումները [DESIGN.md](DESIGN.md)-ում են։

## Լիցենզիա

[AGPL-3.0-or-later](LICENSE).

---

<div align="center">
  <sub>© 2024 - 2026 Anidzen Labs. Innovation through simplicity.</sub><br/>
  <sub>Built by <a href="https://anidzen.com">anidzen.com</a> and <a href="https://vahe-sargsyan.com/">w33bvGL</a></sub>
</div>
