An on-off setting that applies at once.

- `v-model`, text in the default slot or `label`. Without visible text (a switch in a table cell) give `aria-label`: it names the track and no empty label is drawn. In a table cell a switch of size `md` is drawn small, like a checkbox. In a form it sits in `MField` for the hint. A choice that is submitted later is `MCheckbox`.
- In a table cell, wrap it in `@click.stop` so the row does not open, and give it a hidden text with `MVisuallyHidden`.
