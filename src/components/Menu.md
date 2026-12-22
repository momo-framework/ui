A dropdown list of actions behind a trigger.

- Trigger in the `trigger` slot (usually an `MButton` with an icon). `items`: `MenuItem[]` with `label`, `icon`, `onSelect`, `tone: 'negative'`, `separated`, `disabled`, `shortcut`, `checked` for a choice. Items between separators form a group, so two sets of `checked` items (a place and a mode) stay apart for screen readers.
- Use for secondary actions of a row or a page and for the profile menu. Navigation lists are `MNavList`; a choice of value is `MSelect`.
- `group` puts items under a heading, `href` turns an item into a link, `kind: 'checkbox'` makes `checked` a toggle. `items` on an item opens a submenu: the arrow toward the end of the line or a hover opens it, the other arrow or Escape closes it. `select` fires with the chosen item, also from a submenu.
- `id` on an item keeps its focus and open submenu when items are added or replaced while the menu is open. Without `id` the same object or the same `label` is followed.
