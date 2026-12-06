The wrapper of every form control: label, hint, error, required mark, ids wired to the control.

- `<MField label hint :error required><MInput v-model /></MField>`. The control inside gets the id, `aria-describedby`, `aria-invalid` and `required` from the field.
- `error` is a string or `null`; it replaces the hint while it is set. `optional` marks the field as optional instead.
- Give every field a label, a placeholder on the control and a hint where the value needs explaining.
- For a switch or a checkbox, the text stays in the control; the field adds the hint.
- `size` on the field sizes the control inside (`<MField size="lg">`); a size on the control itself still wins. Set it once per form instead of on every control.
