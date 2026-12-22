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
  <b>Momo UI-ի Vue կոմպոնենտները վեբ հավելվածների համար։</b><br/>
  Ոճավորված @momo-framework/themes-ի թոքեններով կամ առանց ոճերի՝ pass-through-ով ցանկացած CSS-ի համար։
</div>

<div align="center">
  <a href="README.md">🇬🇧 English</a> · <a href="README.ru.md">🇷🇺 Русский</a> · 🇦🇲 Հայերեն
</div>

---

## Բովանդակություն

- [Հնարավորություններ](#հնարավորություններ)
- [Ինչու](#ինչու)
- [Պահանջներ](#պահանջներ)
- [Արագ մեկնարկ](#արագ-մեկնարկ)
- [Կոմպոնենտներ](#կոմպոնենտներ)
- [Կարգավորում](#կարգավորում)
- [Սքիլ ԱԲ գործակալների համար](#սքիլ-աբ-գործակալների-համար)
- [Մշակում](#մշակում)
- [Կարգավիճակ](#կարգավիճակ)
- [Լիցենզիա](#լիցենզիա)

---

## Հնարավորություններ

- 89 կոմպոնենտ, գրանցվում են որպես `M<Name>`՝ `MButton`, `MDataTable`,
  `MField`
- Ոճավորված ռեժիմում `styles.css`-ը նկարում է յուրաքանչյուր կոմպոնենտ
  թոքեններից
- `unstyled: true`-ն պահում է վարքը, ARIA-ն և ստեղնաշարը, իսկ տեսքը
  նկարում է հավելվածը
- `pt`-ն յուրաքանչյուր մասի վրա ընդունում է ատրիբուտներ, դասերի տող կամ
  վիճակից կախված ֆունկցիա՝ պլագինում և առանձին օրինակում
- Յուրաքանչյուր մաս ունի `data-scope`, `data-part` և վիճակ, օրինակ
  `data-open` կամ `data-invalid`
- Ստեղնաշարը և ARIA-ն ըստ WAI-ARIA օրինաչափությունների՝ listbox-ի, մենյուի,
  ներդիրների, երկխոսության և փոխանջատիչի համար
- Երկխոսությունը ֆոկուսը պահում է ներսում, հետևի էջը դարձնում է `inert` և
  փակվելուց հետո վերադարձնում է ֆոկուսը
- Երկխոսությունները, մենյուները, popover-ները, հուշումները և toast-երը
  բացվում են զննարկչի top layer-ում՝ հավելվածի ցանկացած `z-index`-ից վեր
- `virtual`-ը `DataTable`-ում, `Select`-ում, `Tree`-ում և `Combobox`-ում նկարում
  է միայն տեսանելի տողերը և ևս 6-ական յուրաքանչյուր կողմից
- `Form`-ը ուղարկելուց առաջ ստուգում է յուրաքանչյուր `Field` և ֆոկուսը
  տանում է առաջին սխալին
- Թռուցիկներն ունեն ֆիքսված դիրքավորում և շրջում, ուստի աղյուսակի
  `overflow: hidden`-ը մենյուն չի կտրում
- `@momo-framework/themes`-ի 23 պրեսեթ, լռելյայն `material`
- `useTheme()`-ը ընթացքում փոխում է պրեսեթը, գույները կամ ցանկացած թոքեն
- `ThemeScope`-ը էջի մի մասին տալիս է իր պրեսեթը և սխեման
- Ինտերֆեյսի տեքստերը անգլերեն, ռուսերեն և հայերեն են, vue-i18n-ի միջոցով,
  եթե այն կա հավելվածում
- RTL `dir: 'rtl'`-ով՝ տրամաբանական հատկություններ, հայելային մենյուներ,
  հեռախոսներն ու թվերը մնում են ձախից աջ
- Օվերլեյներն անիմացնում է հենց բրաուզերը `@momo-framework/motion`-ի միջոցով, GSAP-ը
  բեռնվում է միայն այն պրեսեթի համար, որին պետք է
- Լռելյայն արժեքներ երեք մակարդակում՝ prop, մոտակա `<MDefaults>`, պլագին
- Յուրաքանչյուր կոնտրոլ ունի մեկ բարձրություն ամեն չափի համար, թեստերը այն
  չափում են Chromium-ում
- Storybook բոլոր կոմպոնենտներով՝
  [momo-framework.github.io/ui](https://momo-framework.github.io/ui/)

## Ինչու

Հավելվածի էկրանների մեծ մասը աղյուսակներ, ձևեր և երկխոսություններ են՝
լինի CRM, ադմին վահանակ, գրանցման էջ թե անձնական կաբինետ, և հենց դրանք են
ամենադժվարը ճիշտ անել՝ ստեղնաշարը ցուցակում, ֆոկուսը
երկխոսությունը փակելուց հետո, ոլորվող աղյուսակով կտրված մենյուն, ցատկող
բեռնման կոճակը։ Ընդհանուր կիտի վրա փաթաթանը նշանակում է պայքար նրա ոճերի
դեմ յուրաքանչյուր պատվիրատուի համար։ Այստեղ վարքը և տեսքը առանձին շերտեր
են։ Վարքը և մատչելիությունը նույնն են բոլոր հավելվածներում, տեսքը տալիս են
թոքենները կամ հավելվածի սեփական CSS-ը `pt`-ի միջոցով։

## Պահանջներ

- Vue 3.5 կամ ավելի նոր, միակ peer կախվածությունը
- Հավաքիչ, որը կարդում է ESM և CSS ներմուծումներ, օրինակ Vite
- Node 22.0 կամ ավելի նոր, եթե էջերը նկարում է սերվերը։ Հավաքածուի մշակումն
  ընթանում է Node 24-ով, նույն տարբերակով, ինչ CI-ը
- Nuxt հավելվածները տեղադրում են
  [`@momo-framework/nuxt`](https://github.com/momo-framework/ui-nuxt)՝
  ներքևի պլագինի փոխարեն

## Արագ մեկնարկ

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

`@momo-framework/ui/all`-ը բոլոր կոմպոնենտները գրանցում է որպես `M<Name>`։
Մի քանի կոմպոնենտ օգտագործող հավելվածը վերցնում է արմատի պլագինը՝ 10,1 ԿԲ
gzip, և կոմպոնենտները ներմուծում է անունով՝

```ts
import MomoUI, { Button, Dialog } from '@momo-framework/ui'
```

Մյուս մուտքերը՝

- **`@momo-framework/ui/conversation`.** `Message`, `MessageGroup`,
  `ConversationItem`, `DateDivider`՝ իրենց `conversation.css`-ով
- **`@momo-framework/ui/dates`, `/times`, `/rules`.** Ամսաթվեր, ժամ և ձևերի
  կանոններ առանց Vue-ի, նաև սերվերի համար
- **`@momo-framework/ui/vitals`.** Այցելուների մոտ չափում է, թե որքան արագ է
  հավելվածը պատասխանում սեղմումին և ստեղնին, առանց դաշտերի արժեքների
- **`@momo-framework/ui/catalog`.** Կոմպոնենտների ցանկը հավաքման գործիքի
  համար

Առանց ոճերի, ցանկացած CSS ֆրեյմվորքով՝

```ts
app.use(MomoUI, {
  unstyled: true,
  pt: {
    button: { root: ({ state }) => ['inline-flex h-9 items-center rounded px-3', state.variant === 'solid' && 'bg-teal-700 text-white'] },
  },
})
```

## Կոմպոնենտներ

- **Գործողություններ.** `Actions`, `Button`, `ButtonGroup`, `ToggleButton`, `Menu`,
  `SegmentedControl`, `CommandPalette`, `FullscreenButton`
- **Ձևեր.** `Field`, `Input`, `Textarea`, `PasswordInput`, `Select`,
  `Combobox`, `TagsInput`, `Checkbox`, `RadioGroup`, `Switch`, `NumberInput`,
  `Slider`, `PinInput`, `Rating`, `ColorPicker`, `FileUpload`
- **Ամսաթվեր և ժամ.** `Calendar`, `DatePicker`, `TimePicker`,
  `TimeRangePicker`, `Clock`
- **Տվյալներ.** `DataTable`, `SelectionBar`, `Pagination`, `List`, `Tree`,
  `DescriptionList`, `Timeline`, `Stat`, `Stepper`, `Tabs`, `Accordion`,
  `Collapsible`
- **Հաղորդագրություններ.** `Message`, `MessageGroup`, `ConversationItem`,
  `DateDivider`
- **Արձագանք.** `Alert`, `ToastViewport`, `ConfirmDialog`, `Progress`,
  `Spinner`, `Skeleton`, `EmptyState`, `Badge`, `Tag`, `Kbd`
- **Հավելվածի շրջանակ.** `AppShell`, `NavList`, `NavigationSwitcher`,
  `Breadcrumbs`, `LocaleSwitcher`, `ThemeSwitcher`
- **Դասավորություն.** `Stack`, `Grid`, `Container`, `Split`, `Spacer`,
  `Divider`, `AspectRatio`, `ScrollArea`, `VisuallyHidden`
- **Մակերեսներ և շերտեր.** `Card`, `Panel`, `Dialog`, `Popover`, `Tooltip`,
  `Carousel`, `Avatar`, `Icon`
- **Կոնտեքստ.** `Defaults`, `ThemeScope`, `Motion`, `MotionGroup`

Յուրաքանչյուրի props-ը, սլոթերը և մասերը Storybook-ում են և ներքևի սքիլում։
Սեփական մեծ գրադարան ունեցող կոմպոնենտներն առանձին փաթեթներում են, յուրաքանչյուրն
իր Storybook-ով՝
[`@momo-framework/phone`](https://github.com/momo-framework/ui-phone)՝
`PhoneInput`-ի համար,
[`@momo-framework/media`](https://github.com/momo-framework/ui-media)՝
`ImageField`-ի և `ImageEditor`-ի համար,
[`@momo-framework/maps`](https://github.com/momo-framework/ui-maps)՝ `Map`-ի
և `LocationInput`-ի համար,
[`@momo-framework/charts`](https://github.com/momo-framework/ui-charts)՝
գրաֆիկների համար և
[`@momo-framework/qrcode`](https://github.com/momo-framework/ui-qrcode)՝
`QrCode`-ի համար։

## Կարգավորում

`app.use(MomoUI, options)`-ի կարգավորումները՝

- **`preset`, `theme`.** `@momo-framework/themes`-ի պրեսեթը և դրա primary-ն,
  surface-ը, խտությունը, ripple-ը և դաշտերի տարբերակը
- **`unstyled`, `pt`, `ptOptions`.** Առանց կիտի ոճերի, և pass-through ըստ
  մասերի
- **`locale`, `i18n`, `messages`.** Լեզուն, vue-i18n օրինակ կամ `false`՝
  ներկառուցված թարգմանչի համար, և սեփական բառերը
- **`timeZone`.** `Calendar`-ի այսօրվա օրվա ժամային գոտին, օրինակ
  `Asia/Yerevan`․ սերվերն ու զննարկիչը նշում են նույն օրը
- **`dir`.** `ltr` կամ `rtl`
- **`colorMode`.** Լուսավոր կամ մուգ սխեմայի արտաքին աղբյուր, օրինակ cookie
  Nuxt-ում
- **`defaults`.** Props ըստ կոմպոնենտների, օրինակ
  `{ Button: { variant: 'outline' } }`
- **`motion`.** Պրեսեթ յուրաքանչյուր օվերլեյի համար, կամ `false`՝ CSS
  անցումների համար։ `pop`-ի նման պրեսեթներին և `v-reveal` դիրեկտիվին պետք են
  `gsap`-ը հավելվածում և `engine: gsapEngine()`-ը
  `@momo-framework/motion/gsap`-ից
- **`reset`.** `false`-ն անջատում է կիտի reset-ը `momo.reset` շերտում
- **`icons`.** Պատկերակների հավաքածուներ ներկառուցված 39 Lucide պատկերակներից
  բացի, օրինակ `@iconify-json/lucide`։ `fallbackToApi: true`-ն անծանոթ անունը
  բեռնում է Iconify API-ից, լռելյայն անջատված է
- **`prefix`.** Միայն `@momo-framework/ui/all`-ում՝ կոմպոնենտների նախածանցը,
  լռելյայն `M`

Մի քանի կոմպոնենտ օգտագործող հավելվածը կարող է վերցնել միայն դրանց
ոճերը։ `Button`-ն իր սպիների հետ 3,5 ԿԲ gzip է, ամբողջ `styles.css`-ը՝ 22,6 ԿԲ․

```ts
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { momoStyles } from '@momo-framework/ui/styles'

export default defineConfig({
  plugins: [vue(), momoStyles({ components: ['Button', 'Dialog'] })],
})
```

Ներմուծվում է `virtual:momo-ui/styles.css`-ը `@momo-framework/ui/styles.css`-ի
փոխարեն։ Նշված կոմպոնենտների ներսի կոմպոնենտներն ավելանում են ինքնաբերաբար,
անունների հերթականությունը արդյունքը չի փոխում։ Առանց Vite-ի
`stylesFor(['Button'])`-ը վերադարձնում է տեքստը։

## Սքիլ ԱԲ գործակալների համար

Փաթեթում կա `momo-ui` սքիլը Claude Code-ի, Codex-ի, Cursor-ի և այլ
գործակալների համար, որոնք կարդում են [Agent Skills](https://agentskills.io/specification)
ձևաչափը՝ կիտի կանոնները, դասավորության և ձևերի օրինաչափությունները և էջ
յուրաքանչյուր կոմպոնենտի համար՝ իր props-ով, իրադարձություններով, սլոթերով,
մասերով և տիպերով։ Տեղադրիչը պատճենում է նաև `@momo-framework/phone`,
`charts`, `maps`, `media`, `qrcode` և `motion` փաթեթների սքիլները, եթե դրանք
տեղադրված են։

```bash
pnpm exec momo-ui-skills            # copies the skill of every @momo-framework package to .claude/skills
pnpm exec momo-ui-skills --agents   # also to .agents/skills
pnpm exec momo-ui-skills --force    # replaces files you changed, a copy goes to .momo-ui-skills
pnpm exec momo-ui-skills --list     # prints the skills it would copy
pnpm exec momo-ui-skills build      # in a package: builds skills/<skill> into dist/skills/<skill>
```

Թարմացումից հետո հրամանը կրկին են գործարկում։ Սքիլը npm արխիվում է՝
`dist/skills/momo-ui`-ում, ուստի այն գտնում է նաև `npx skills-npm`-ը։ Էջի API
մասը ստեղծվում է կոդից build-ի ժամանակ։ Կոմպոնենտի նշումը գրվում է ձեռքով
նրա կողքին՝ `src/components/<Name>.md`-ում, և build-ը կանգ է առնում, եթե
կոմպոնենտը նշում չունի։ Բոլոր փաթեթների կանոնները
[SKILLS-STYLE.md](https://gitlab.com/anidzen/design-assets/-/raw/main/SKILLS-STYLE.md)-ում են։

## Մշակում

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

`pnpm run test`-ը աշխատեցնում է unit թեստերը happy-dom-ում և յուրաքանչյուր
պատմություն Chromium-ում axe-ով, հետո ձախողվում է, եթե տողերի, ճյուղերի
կամ ֆունկցիաների ծածկույթը 100%-ից ցածր է։ `pnpm run visual`-ը
համեմատում է `material`, `carbon` և `fluent` պրեսեթների 12 նկար՝ լուսավոր
և մութ սխեմայով, ինչպես նաև 255 պատմություններից յուրաքանչյուրի նկարը
`material`-ով՝ լուսավոր և մութ սխեմայով, `test/visual/__screenshots__`-ի հետ։
Պատմությունը դուրս է գալիս նկարներից `parameters: { visual: false }`-ով։ `pnpm run engines`-ը
ստուգում է ոլորման գոտիները, աղյուսակները, լողացող շերտերը և թեմայի
տիրույթները Firefox-ում և WebKit-ում։ CI-ը գործարկում է `lint`, `typecheck`,
`types`, `size`, `test`, `visual` և `engines` յուրաքանչյուր pull request-ի
և `main`-ի push-ի ժամանակ։ Visual references workflow-ը CI-ում նորից է
նկարում էկրանները տեսքի պլանավորված փոփոխությունից հետո։

`pnpm run types`-ը նաև համեմատում է հանրային API-ն `api.txt`-ի հետ՝ մուտքերը,
props-երը, իրադարձությունները, սլոթերը, մասերը և տոկենները։ `pnpm run api`-ն
նորից է գրում ֆայլը։

`pnpm run integration`-ը վերցնում է Momo UI-ի տասը փաթեթները
`integration/repos.json`-ի քոմիթներով, փաթեթավորում է դրանք և արխիվներից
հավաքում մեկ հավելված Vue-ով և մեկը Nuxt-ով՝ npm-ի տարբերակներից նորերին, հետո
հետ, իսկ Vue-ով նաև ամենահին հավաքածուով, որն ընդունում են ընդլայնումները։
`--source ..`-ը քոմիթները վերցնում է հարևան թղթապանակներից,
`node integration/pin.mjs ..`-ը դրանց քոմիթները գրում է ֆայլի մեջ։

`pnpm run bench:ssr`-ը չափում է սերվերի վրա նկարելը, `--compare <ֆայլ>`-ը
համեմատում է այն նախորդ չափման հետ։ `pnpm run bench:browser`-ը `.bench`-ում
գրում է, թե որ ֆայլերն է էջը բեռնում և երբ, դանդաղեցված պրոցեսորով սեղմումի և
ստեղնի պատասխանի ժամանակը, 100 000 գրառման ոլորումը և հիշողությունը
երկխոսության, գրաֆիկի, քարտեզի և պատկերի խմբագրի 100 բացումից հետո։
Տարբերակների արդյունքները `bench/results`-ում են։

## Կարգավիճակ

0.22, աջակցվում է։ Փոփոխություններն ըստ տարբերակների
[CHANGELOG.md](CHANGELOG.md)-ում են։ Հանրային API՝ պլագինը և դրա
կարգավորումները, կոմպոնենտները իրենց props-ով, սլոթերով և `pt` մասերով, և
`package.json`-ի մուտքերի արտահանումները։ Տեսքի որոշումները [DESIGN.md](DESIGN.md)-ում
են։

## Լիցենզիա

[AGPL-3.0-or-later](LICENSE).
---

<div align="center">
  <sub>© 2024 - 2026 Anidzen Labs. Innovation through simplicity.</sub><br/>
  <sub>Built by <a href="https://vahe-sargsyan.com/">w33bvGL</a></sub>
</div>
