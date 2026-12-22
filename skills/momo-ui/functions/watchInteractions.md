Measures in the app of the visitor how long the screen takes to answer a click or a key (INP) and gives one report per page.

```ts
import { watchInteractions } from '@momo-framework/ui/vitals'

watchInteractions({
  version: import.meta.env.VITE_APP_VERSION,
  route: () => String(router.currentRoute.value.name),
  share: 0.1,
  send: report => navigator.sendBeacon('/api/vitals', JSON.stringify(report)),
})
```

- A report holds `version`, `route`, `device` (`touch` or `mouse`), `kind` (`pointer` or `keyboard`), `part` of the kit that was touched (`select.trigger`), `inp` in milliseconds and its three pieces: `wait` before the handlers, `work` inside them, `paint` after them. It holds no text, no value of a field and no id.
- `route` gives the name of the route, not its address: an address may carry the number of a client.
- A report goes when the route changes on the next interaction and when the page is hidden. `share` is the part of visits that are measured.
- Safari before 26.2 and the server have no such measurement: nothing is sent.
- Returns a function that stops the measurement.
