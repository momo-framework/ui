A CSS grid by the space scale: fixed columns, a template, or as many columns as fit a minimum width.

- Cards and tiles that wrap: `min="14rem"`. Fixed: `:columns="3"` or `columns="2fr 1fr"`. `fit` stretches the last row.
- Fields of a form: `:columns="2" min="16rem"` gives at most two columns and one when the dialog or window is narrow. Fixed columns only for grids that mean a count: days of a week, sites of a tooth.
- `gap`, `rowGap` from the space scale. Use it instead of a grid in your own CSS.
