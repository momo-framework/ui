Actions from one list: buttons while there is room, the rest in a menu "More actions".

- `items` are the items of `MMenu`: `label`, `icon`, `disabled`, `tone`, `checked`, `href`, `onSelect`, and `items` for a button that opens a menu of its own. `select` fires for each of them.
- Put it inside `MToolbar`, `MButtonGroup` or an `MStack` with `direction="row"`, next to controls of your own. It measures the place left there, and in a column all buttons stay.
- `compact` shows only icons and keeps the label for the hint and for screen readers. `variant`, `tone` and `size` come from the group, `ghost` and `neutral` without one.
