Turns a token tree into CSS variables for one component instance, for `:style`.

```vue
<MSwitch :style="momoTokens('switch', { trackChecked: '{warning.solid}' })" />
```

- In Nuxt it is auto-imported as `momoTokens`; in Vue import `tokens` from `@momo-framework/ui`.
- `{warning.solid}` refers to another token and becomes `var(--m-warning-solid)`.
- For many instances use `update` of `useTheme` or `MThemeScope` instead.
