Keeps Tab inside a container while it is active and returns focus when it closes.

```ts
useFocusTrap(panel, open, () => panel.value?.querySelector('input'))
```

- The third argument picks the element that gets focus first.
- Traps stack: only the newest one moves the focus, a focus that escaped comes back on the next Tab, and unmounting an open trap returns the focus too.
- The fourth argument `{ restore }` names where the focus goes back. Without it the focus goes to the opener, and when the opener is gone or disabled, to its next neighbour, then to the one before: a dialog that deleted a row leaves the focus on the next row.
- Two traps opened in one tick give the focus only to the top one. Traps of another document (an iframe) do not compete.
- `MDialog` and other overlays of the kit already trap focus.
