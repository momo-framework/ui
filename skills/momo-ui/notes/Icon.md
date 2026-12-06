An icon by name from a registered collection: `lucide:trash-2`.

- The kit carries the 38 Lucide icons its components draw (`ICON`, `LUCIDE`). Register any other set once, in `icons.collections` of the plugin or with `registerIconCollection()`, for example `lucide` from `@iconify-json/lucide`.
- An unknown name draws an empty box and Vue warns once in development. `icons.fallbackToApi: true` loads it from `api.iconify.design` instead, off by default since 0.17.
- Decorative by default. Give `label` when the icon alone carries meaning. `spin` for a loading icon.
- Inside a button put it in the `leading` or `trailing` slot.
