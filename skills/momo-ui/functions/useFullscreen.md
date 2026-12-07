Puts an element or the whole page into fullscreen.

```ts
const panel = ref<HTMLElement>()
const { supported, active, toggle } = useFullscreen(panel)
```

- Without a target it works on the whole document.
- `enter`, `exit` and `toggle` resolve to `false` when the browser refuses, they never throw.
- `supported` is known after mount; hide the control while it is `false`.
- A ready button: `MFullscreenButton`.
- Not auto-imported: `import { useFullscreen } from '@momo-framework/ui'`.
