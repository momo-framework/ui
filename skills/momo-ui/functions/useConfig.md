The resolved plugin config of the kit: preset, i18n, defaults, `pt`, icons, time zone.

```ts
const config = useConfig()
```

- Each app on the page has its own config, also without the plugin.
- For components built on top of the kit. In an app, read the theme with `useTheme` and the language with `useLocale`.
