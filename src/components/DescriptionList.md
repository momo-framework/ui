Pairs of a label and a value: the details of a record.

- `items`: `Description[]` (`{ key, label, value, wide?, ltr? }`). `wide` spans all columns; `ltr` keeps phones and numbers left to right. `columns` 1 to 3 is the most it shows: a column narrower than 12rem (20rem inline) drops to fewer, by the width of its container, not the screen. `layout="inline"` puts the label beside the value.
- Use for read-only details of a patient or an order instead of a hand-made grid of labels.
