Date helpers on plain `YYYY-MM-DD` strings that never move a day with the time zone.

```ts
import { toIso } from '@momo-framework/ui/dates'

const visit = toIso(new Date())
const next = addMonths(visit, 1)
const due = addDays(today(), 14)
```

- `fromIso` gives a `Date` at midnight UTC; `today()` is the date on the clock of the person.
- `addMonths` keeps the last day of a shorter month: 31 January plus one month is 28 or 29 February.
