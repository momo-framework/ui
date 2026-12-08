A table of rows with columns, cell slots, sorting, selection, loading skeletons, an empty slot and reordering by drag.

- `rows`, `columns`, `row-key` are required. A column: `{ key, label, width?, align?, sortable?, filter?, hideLabel?, priority?, format?(row) }`. Give the actions column `label: ''` and `align: 'end'`.
- Cells: `<template #cell-status="{ row }">`. Headers: `#header-<key>`. These slots are not in the list below because their names are built from the column keys.
- `clickable` with `@row-click` opens a row by click or Enter. Buttons, links and inputs in cells do not trigger it; still wrap a cell of actions in `@click.stop`.
- `loading` draws skeleton rows when there are none and dims the rows that are there. The `empty` slot takes an `MEmptyState`.
- Sorting: `sortable` columns sort locally; `sorting="server"` with `v-model:sort` leaves it to you.
- Filter in the header: `filter: { options: [{ value, label }], multiple? }` draws a funnel after the label, a menu of «All» and one value, or of checkboxes with «Clear filter» when `multiple`. The chosen values live in `v-model:filters` (`{ [key]: string[] }`), the table does not filter rows itself: bind the same state your filter bar uses. A filtered header has `data-filtered`, its button `data-active`. Only for columns with a short set of values (yes/no, kind, status); free text is searched.
- Selection: `selectable="multiple"` with `v-model:selection` and `MSelectionBar` for bulk actions.
- Manual order: `reorderable` shows a grip at the start of each row. The person drags it or moves the row with the up and down arrows; the table emits `reorder` with all keys in the new order and keeps that order until `rows` changes. Save the keys and reload the rows. Local sort is off while `reorderable`. Turn it off while the list is filtered, so the order of hidden rows is not lost.
- Narrow place: give the columns that may go a `priority` (1 goes last, bigger goes first; no `priority` never goes). When the table is wider than its frame, it hides them one by one and adds a chevron at the end of each row that opens the hidden values under the row, with the same cell slots. Keep the name and the actions without `priority`.
- The grip, the boxes and the chevron keep their width and stand in the corners of each row; they stay there when the frame scrolls sideways. When every data column has a `width`, the first `%` column (or the first column) takes the spare room, so a fixed width never stretches the service columns.
- `label` names the table for screen readers. `density`, `striped`, `stickyHeader` for long lists.
- `virtual` draws only the rows in view. The table needs a height of its own; `aria-rowcount` and `aria-rowindex` keep the full count for screen readers.
