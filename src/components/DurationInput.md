A duration field: minutes typed or picked from the usual lengths behind a button. Values are minutes (`90` is 1 hr 30 min), `null` when empty.

- Typing takes `90`, `1:30`, `1 h 30 min`, `1,5 ч`, `1ժ 30ր`; the field shows the length in the words of the language, `1 hr 30 min`. The arrows step it by `step`, with Shift by an hour. A wrong length, or one outside `min` and `max`, marks the field invalid and keeps the last good value. `validity` reports `false` for a text it cannot take and `true` once it is corrected; inside `MForm` such a text stops the submit.
- `presets` are the lengths in the menu (15, 30, 45 min, 1, 1.5 and 2 hours by default); the chosen one is checked. `clearable` adds a cross. Inside `MField` it takes the label, the hint and the size.
- Use it for any length of time: a service, a visit, a break. Never a `MNumberInput` of minutes with a label "min", and never a `MSelect` of lengths.
