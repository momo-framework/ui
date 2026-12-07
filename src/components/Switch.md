An on-off setting that applies at once.

- `v-model`, text in the default slot or `label`. In a form it sits in `MField` for the hint. A choice that is submitted later is `MCheckbox`.
- In a table cell, wrap it in `@click.stop` so the row does not open, and give it a hidden text with `MVisuallyHidden`.
