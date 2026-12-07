Reads and changes the preset, the colours and the density at runtime.

```ts
const theme = useTheme()
theme.set({ primary: 'teal', density: 'compact' })
theme.use(carbon)
theme.update({ semantic: { radius: { control: '6px' } } })
```

- `set` rebuilds the current preset with new theme options.
- `use(preset)` switches the preset and keeps the colours and density; `use(preset, false)` takes the preset as it is.
- `update` changes single tokens of the current preset.
- `state` is a computed `{ name, options }` for a settings screen.
- For part of the page only, use `MThemeScope`, not this.
- Auto-imported in Nuxt.
