The wrapper of every form control: label, hint, error, required mark, ids wired to the control.

- `<MField label hint :error required><MInput v-model /></MField>`. The control inside gets the id, `aria-describedby`, `aria-invalid` and `required` from the field.
- `error` is a string or `null`. While it is set the hint is hidden and still read after the error by a screen reader. `optional` marks the field as optional instead.
- Give every field a label, a placeholder on the control and a hint where the value needs explaining.
- For a switch or a checkbox, the text stays in the control; the field adds the hint.
- `size` on the field sizes the control inside (`<MField size="lg">`); a size on the control itself still wins. Set it once per form instead of on every control.
- Inside `MForm` the field checks itself: give it `:value` (the same value as the control) and `required` or `:rules`. The error shows once the focus leaves the field or after the first submit, and goes away as soon as the value is right. `name` keys the field in the `invalid` event, the label by default.
- Text a control cannot read (a wrong date, time, length or number) is an error of the field at once, with the message of the control, and `MForm` does not submit until it is corrected. A reset puts the last value back into the text.
