A tree of nested items with expand and select, by keyboard and pointer.

- `nodes`: `TreeNode[]` with `id`, `label`, `children`. `v-model:selected`, `v-model:expanded`; the `item` slot draws a row.
- Keyboard of the WAI-ARIA tree: arrows, Home, End, `*` opens every sibling, a letter jumps to the next row that starts with it.
- A click on a branch row opens or closes it and selects it; the chevron only opens or closes. A disabled branch opens and closes by click, arrows and `*` but is never selected.
- Lazy children: mark the node `lazy` and pass `load(node, signal)`. While it waits the row has `aria-busy` and a "Loading" row under it, a failure shows "Could not load" with Try again (the right arrow retries too), closing the branch aborts the `signal`. An empty answer turns the node into a leaf.
- Data that loops (a node inside itself) is cut at the repeat with a warning in the console; a branch 5000 levels deep still draws.
- `size`: `sm`, `md` (default), `lg`, the row height of the controls of that size.
- `virtual` draws only the rows in view, for trees of thousands of rows. Give the tree a height of its own (`style="block-size: 20rem"`); the keyboard still walks every row.
