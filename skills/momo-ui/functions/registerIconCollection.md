Adds icons of your own under a prefix so `MIcon name="<prefix>:<name>"` finds them.

```ts
registerIconCollection('med', { tooth: { body: '<path d="…"/>', width: 24, height: 24 } })
```

- Takes Iconify JSON icons or `{ body, width, height }`.
- Call it once at start, before the icons render, e.g. in a plugin.
- Lucide icons work without this: `lucide:trash-2`.
