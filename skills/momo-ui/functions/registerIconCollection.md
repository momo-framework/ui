Adds icons of your own under a prefix so `MIcon name="<prefix>:<name>"` finds them.

```ts
registerIconCollection('med', { tooth: { body: '<path d="…"/>', width: 24, height: 24 } })
```

- Takes Iconify JSON icons or `{ body, width, height }`.
- Icons already on the page appear once their collection is registered; a second collection under the same prefix covers the names of the first.
- The collection is shared by every app of the page. On a server with different brands give `icons.collections` to `install` instead: it belongs to that app only.
- The 39 Lucide icons of the kit are registered by the plugin. For any other, such as `lucide:trash-2`, register `icons` of `@iconify-json/lucide`.
