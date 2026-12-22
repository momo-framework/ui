A start and an end date in one control, `v-model:from` and `v-model:to`, ISO strings.

- Both ends are typed in the order of the language or picked in one calendar: the first click sets the start, the second sets the end and closes. A click before the start begins again from that day. While the end is open, the days up to the pointer are lit.
- An end before the start marks the field invalid. `min`, `max`, `unavailable`, `clearable`, `size` work as in `MDatePicker`. `pick` fires with `{ from, to }` when the end is chosen.
- Use it for a stay, a report period, a vacation. Two `MDatePicker` side by side only when the dates are independent.
- `v-model:range` takes both ends as one object, `{ from, to }` or `null`, and changes once per choice. `v-model:from` and `v-model:to` stay for two separate values.
