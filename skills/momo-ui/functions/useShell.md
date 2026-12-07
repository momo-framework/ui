Controls the `MAppShell` the component sits in: open, close or collapse the navigation.

```ts
const shell = useShell()
shell?.close()
shell?.set({ navigation: 'top' })
```

- Returns `null` outside `MAppShell`, so call through `?.`.
- `close()` after a click on a link in the mobile drawer.
- `set` changes the layout and animates from `origin` when given.
- Auto-imported in Nuxt.
