A time field: the time is typed or picked on the dial of `MClock` behind a button. Values are minutes of the day (`570` is 09:30), `null` when empty.

- Typing takes `930`, `9.30`, `9:30`, `2pm`; the arrows step it by `step`, with Shift by an hour. A wrong or blocked time marks the field invalid and keeps the last good value. `validity` reports `false` for a text it cannot take and `true` once it is corrected; inside `MForm` such a text stops the submit.
- `min`, `max`, `unavailable(minute)`, `step`, `hour-cycle`, `locale` as in `MClock`; `clearable` adds a cross. Inside `MField` it takes the label, the hint and the size.
- Never build a time out of `MSelect` with a list of half hours: this field is the one for a time.
