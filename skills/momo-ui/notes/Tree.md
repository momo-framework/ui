A tree of nested items with expand and select, by keyboard and pointer.

- `nodes`: `TreeNode[]` with `id`, `label`, `children`. `v-model:selected`, `v-model:expanded`; the `item` slot draws a row.
- Keyboard of the WAI-ARIA tree: arrows, Home, End, `*` opens every sibling, a letter jumps to the next row that starts with it.
- A click on a branch row opens or closes it and selects it; the chevron only opens or closes. Lazy children: put one disabled placeholder child and load on `update:expanded`.
- `size`: `sm`, `md` (default), `lg`, the row height of the controls of that size.
