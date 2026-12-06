Sections that open one at a time or several at once, from a list of items.

- Use for long settings or FAQ-like content where only one part is read at a time. One lone section is `MCollapsible`.
- `v-model` holds the open value (`multiple` makes it an array). `variant`: `contained` (default), `separated`, `plain`. `level` sets the heading level of the titles. Past six sections the panels stop being landmark regions, as WAI-ARIA advises.
- Custom content of a section through the `item` slot, custom title through `title`.
