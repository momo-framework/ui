Compares the reports of `watchInteractions` from two releases: p75 of INP on the same route, device and kind of interaction.

```ts
import { compareInteractions } from '@momo-framework/ui/vitals'

const worse = compareInteractions(reportsOf('4.1.0'), reportsOf('4.2.0'))
  .filter(({ enough, before, after }) => enough && after! > 200 && after! > before!)
```

- Works on the server. `least` is the fewest visits on each side, 200 by default: below it `enough` is `false`, and the row says nothing about the release.
- `before` or `after` is `null` when one release has no reports for the group.
