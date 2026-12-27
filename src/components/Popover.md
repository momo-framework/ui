A floating panel attached to a trigger, for content that is not a list of actions.

- Trigger in the `trigger` slot, content in the default slot, `v-model:open`, `placement`, `width`, `title`.
- `sheet` docks it to the bottom of a phone, full width, with the page dimmed. The date and time pickers do this by themselves.
- Actions are `MMenu`; a hint is `MTooltip`; a form that needs focus and space is `MDialog`.
