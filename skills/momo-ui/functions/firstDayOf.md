The first day of the week of a locale: 0 is Sunday, 1 is Monday.

```ts
import { firstDayOf } from '@momo-framework/ui/dates'

firstDayOf('hy')
firstDayOf('en-US')
```

- Reads `Intl.Locale` week info; a browser without it, or a bad tag, gives Monday.
- `MCalendar` and `MDatePicker` use it when `firstDay` is not set.
