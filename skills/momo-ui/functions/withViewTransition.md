Runs a change of the page inside a view transition: the new state fades in over the old one, or the shell morphs.

```ts
await withViewTransition(() => { mode.value = 'dark' })
```

- `'fade'` (default) cross-fades the whole page; CSS transitions are off while it runs, so colours change once and do not flicker twice. `'morph'` moves the parts of `MAppShell`.
- Without browser support, with reduced motion or in a hidden tab the change just runs.
- The promise resolves when the transition has ended and rejects when the change itself fails.
