Positions a floating element next to an anchor and keeps it on screen.

```ts
const { style, placement } = useFloating(anchor, popup, open, () => ({ placement: 'bottom-start', offset: 6 }))
```

- Bind `style` to the floating element; `placement` is the side it actually took.
- Before building a popup, check `MPopover`, `MMenu` and `MTooltip`.
