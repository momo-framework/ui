Reads a date typed in the numeric order of a locale and returns an ISO date, or `null`.

```ts
import { parseDate } from '@momo-framework/ui/dates'

parseDate('22.11.2026', 'ru')
parseDate('11/22/2026', 'en-US')
```

- The year must have four digits and the day must exist: `31.02.2026` is `null`.
- `formatNumeric(iso, locale)` writes a date back the same way.
