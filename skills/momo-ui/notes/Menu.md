A dropdown list of actions behind a trigger.

- Trigger in the `trigger` slot (usually an `MButton` with an icon). `items`: `MenuItem[]` with `label`, `icon`, `onSelect`, `tone: 'negative'`, `separated`, `disabled`, `shortcut`, `checked` for a choice. Items between separators form a group, so two sets of `checked` items (a place and a mode) stay apart for screen readers.
- Use for secondary actions of a row or a page and for the profile menu. Navigation lists are `MNavList`; a choice of value is `MSelect`.
