A row of controls that is one stop for Tab: arrows move between the buttons inside, Home and End jump to the ends.

- `label` is required and names the toolbar for screen readers. `orientation: 'vertical'` uses Up and Down. Fields inside keep their own arrows.
- Use for the formatting bar of an editor, the actions above a table, the controls of a player. A group of buttons that are not one set is `MButtonGroup` or `MStack`.
- `MActions` inside draws its buttons from a list and moves the ones without room into a menu.
