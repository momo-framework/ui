A start and an end of a time span in one control, `v-model:from` and `v-model:to`, minutes of the day.

- Both ends are typed or picked on one dial: it walks from the start to the end and closes. Moving the start on the dial keeps the length (`duration`, 60 by default, when there is none yet; the end is left empty when the moved one is `unavailable`); the end must come after the start, otherwise the field is invalid.
- The end may be `1440` (24:00): on the dial it is `00` after the start. `max` below `1440` turns that off. Typed `0:00` or `12:00 AM` at the end means `1440` too.
- The length is shown beside the times; `hide-duration` hides it. `validity` reports whether both ends can be used. `pick` fires with `{ from, to }` when the end is chosen.
- Use it for working hours, a break, a partial day off. Two `MTimePicker` side by side only when the ends are independent.
- `v-model:range` takes both ends as one object, `{ from, to }` or `null`, and changes once per choice. `v-model:from` and `v-model:to` stay for two separate values.
