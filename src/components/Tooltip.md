A short hint shown on hover and on keyboard focus of its child.

- `<MTooltip text="Delete the field"><MButton …/></MTooltip>`. `placement`, `delay` (400 ms), `disabled`. The pointer can move onto the hint without closing it; Escape hides it. The focus of a click, or the focus a closed menu gives back, does not open it.
- It adds its id to `aria-describedby` of the child and takes only that id away, so the hint and the error of a field stay.
- It is a hint, not the only label: an icon button still needs `aria-label`. Explanations of form fields go in `MField hint`.
