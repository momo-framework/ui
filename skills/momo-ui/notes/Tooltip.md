A short hint shown on hover and focus of its child.

- `<MTooltip text="Delete the field"><MButton …/></MTooltip>`. `placement`, `delay` (400 ms), `disabled`. The pointer can move onto the hint without closing it; Escape hides it.
- It is a hint, not the only label: an icon button still needs `aria-label`. Explanations of form fields go in `MField hint`.
