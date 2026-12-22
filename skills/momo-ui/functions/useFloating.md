Positions a floating element next to an anchor and keeps it on screen.

```ts
const { style, placement } = useFloating(anchor, popup, open, () => ({ placement: 'bottom-start', offset: 6 }))
```

- Bind `style` to the floating element; `placement` is the side it actually took.
- Options are read again while open: a new `placement`, `offset`, `width` or `matchWidth` moves the open layer. A new anchor or popup is followed too.
- Two layers on one anchor (a tooltip and a menu) share one CSS anchor name, the anchor name of the app comes back once both have left.
- Without CSS anchor positioning the layer stays inside `visualViewport`, above a phone keyboard and under pinch zoom.
- Before building a popup, check `MPopover`, `MMenu` and `MTooltip`.
