A round dial to pick a time of day, always visible. Values are minutes of the day, `0` to `1439`.

- Use inside a page or popover where the dial stays open. A field that opens a dial is `MTimePicker`, a start and an end is `MTimeRangePicker`.
- The hour first, then the dial turns into minutes (`v-model:view` holds `'hours'` or `'minutes'`). A 24-hour language gets two rings (`1–12` outside, `13–23` and `00` inside), a 12-hour one gets one ring and AM and PM; `hour-cycle` overrides the language.
- Drag or click the hand; the arrows move it, digits type the time, Enter goes on, Home and End jump to the edges. `step` (5 by default) is how the minutes snap.
- `min`, `max`, `unavailable(minute)` grey out what cannot be picked. `pick` fires when the minutes are chosen.
