A menu of actions that opens at the pointer on a right click, or under the focused element on the context menu key and Shift F10.

- Wrap the area in `MContextMenu` and give it `items: MenuItem[]`, the same items as `MMenu`. `disabled` lets the browser menu through. The focus goes back to where it was when the menu closes.
- Use for the actions of a row, a card or a canvas that also have a visible button: a right click is a shortcut, never the only way.
