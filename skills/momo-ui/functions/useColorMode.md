Light, dark or system colour scheme of the kit in a Vue app without Nuxt.

```ts
const { mode, set, resolved } = useColorMode()
set('dark')
```

- `mode` is `'light' | 'dark' | 'system'`; `resolved()` gives the scheme in effect.
- The choice is kept in `localStorage` under `momo-theme`.
- In Nuxt `useColorMode` is the one of `@nuxtjs/color-mode` (`preference`, `value`), and the module feeds it to the kit. Do not import this one there.
- A ready switch: `MThemeSwitcher`.
