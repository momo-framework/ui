A card with more about a link or a name, shown while the pointer rests on it or the focus is on it.

- The trigger goes in the default slot, the card in `content`. It opens after `openDelay` (600 ms) and closes `closeDelay` (300 ms) after the pointer leaves both, so the pointer can travel into the card. A touch does not open it; Escape closes it until the next hover or focus. While the focus is on the trigger or in the card, the pointer leaving does not close it.
- The content is mounted while the card is open and costs nothing at rest, so a board may hold hundreds of them.
- The text of an open card joins the description of the trigger for screen readers. Anything a person must act on in the card needs another way too: the card is a preview, never the only path.
- Use for a person or a record behind a name in a table or a message. Short help on an icon is `MTooltip`; a panel with fields is `MPopover`.
