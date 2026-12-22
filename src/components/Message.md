One message of a conversation: a flat bubble on the tokens of the kit, at most 65 characters wide, text kept as written with its line breaks.

- `side`: `start` for what came in, `end` for what went out (filled with the primary subtle colour); `failed` outlines a message that did not go.
- Slots: default is the text, `extra` sits under the bubble (buttons a bot offered), `footer` under that (delivery state, "Retry").
- Put messages of one author in a row into a `MessageGroup`; it carries the author and the time once.
- Import: `import { Message } from '@momo-framework/ui/conversation'`, styles in `@momo-framework/ui/conversation.css`.
