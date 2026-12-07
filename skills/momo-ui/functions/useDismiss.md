Closes something open on Escape or on a pointer down outside the given elements.

```ts
useDismiss(open, () => [trigger.value, popup.value], () => { open.value = false })
```

- `{ outside: false }` keeps it open on outside clicks, Escape still closes it.
- The reason (`'escape' | 'outside'`) comes to the callback, e.g. to return focus only on Escape.
