Stops the page from scrolling while `active` is true, without the jump of a vanishing scrollbar.

```ts
useScrollLock(open)
```

- Locks are counted, so nested overlays release the page only when the last one closes.
- `MDialog` already locks scroll.
