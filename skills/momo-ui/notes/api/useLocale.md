The current language of the kit, the list of languages and a switch between them.

```ts
const { code, locales, set } = useLocale()
await set('hy')
```

- `locales` gives `{ code, name, dir }` with the name in its own language.
- `set` also writes `lang` and `dir` on `<html>`.
- In Nuxt the language comes from `@nuxtjs/i18n`; this follows it.
- A ready switch: `MLocaleSwitcher`.
- Not auto-imported: `import { useLocale } from '@momo-framework/ui'`.
