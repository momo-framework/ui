Keeps Tab inside a container while it is active and returns focus when it closes.

```ts
useFocusTrap(panel, open, () => panel.value?.querySelector('input'))
```

- The third argument picks the element that gets focus first.
- Traps stack: only the newest one moves the focus, a focus that escaped comes back on the next Tab, and unmounting an open trap returns the focus too.
- `MDialog` and other overlays of the kit already trap focus.
