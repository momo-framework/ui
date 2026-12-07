A start and an end of a time span in one control, `v-model:from` and `v-model:to`, minutes of the day.

- Both ends are typed or picked on one dial: it walks from the start to the end and closes. Moving the start on the dial keeps the length (`duration`, 60 by default, when there is none yet); the end must come after the start, otherwise the field is invalid.
- The end may be `1440` (24:00): on the dial it is `00` after the start. `max` below `1440` turns that off.
- The length is shown beside the times; `hide-duration` hides it. `pick` fires with `{ from, to }` when the end is chosen.
- Use it for working hours, a break, a partial day off. Two `MTimePicker` side by side only when the ends are independent.
