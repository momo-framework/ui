A number with a label, an optional change and a hint: a tile of a dashboard.

- `label`, `value` (number or text), `format` for numbers, `delta` with `deltaLabel` for a change (`invert` when down is good), `hint` for a small note.
- `loading` puts a skeleton on the line of the value, so the tile keeps its height while the data comes.
- Wrap it in `MCard` and lay tiles out with `MGrid min="11rem" fit`. The value sits at the bottom of the tile, so a label on two lines leaves the values of a row on one line.
