An icon by name from a registered collection: `lucide:trash-2`.

- The kit carries the 39 Lucide icons its components draw. `import { x } from '@momo-framework/ui/icons'` puts one glyph (187 B gzip) into the bundle; `ICON` from the main entry holds all of them. Names (`lucide:x`) work after the plugin or `install`; an app that imports components without them calls `registerIconCollection('lucide', LUCIDE)`. Register any other set once, in `icons.collections` of the plugin or with `registerIconCollection()`, for example `lucide` from `@iconify-json/lucide`.
- A package or an app with a few icons of its own lists them in `src/icons.json`, `{ "set": "@iconify-json/lucide", "export": "ICONS", "icons": { "close": "x" } }`. `momo-ui-icons` draws them into `src/icons.ts`, `momo-ui-icons --check` fails in CI when the two differ or the icons have different sizes or strokes.
- An unknown name draws an empty box and Vue warns once in development. `icons.fallbackToApi: true` loads it from `api.iconify.design` instead, off by default since 0.17.
- Decorative by default. Give `label` when the icon alone carries meaning. `spin` for a loading icon.
- Inside a button put it in the `leading` or `trailing` slot.
- The order of the search: data given in `name`, collections of the app (`icons.collections`), collections of `registerIconCollection()`, the bridge (`@nuxt/icon`), the network. A brand logo registered by the app is never taken over by the bridge.
- `icons.system` replaces the icons the kit draws itself: `close`, `expand`, `collapse`, `previous`, `next`, `check`, `clear`. One map changes `MDialog`, `MSelect`, `MCalendar` and the rest.
- An SVG from the network passes an allow list of elements and attributes: scripts, handlers, styles and outside links leave the box empty. Data the app gives itself is drawn as it is, so never build `{ body }` from the input of a person.
