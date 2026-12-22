Messages of one author in a row, with the author and the time shown once.

- `side`: `start` or `end`, the same as its messages; `author` and `time` (`datetime` is the machine value) head the group.
- Slots: default holds `Message`s, `author` replaces the name (an icon for a bot), `avatar` sits beside the group.
- A screen reader reads the group as a section named after the author.
- Import: `import { MessageGroup } from '@momo-framework/ui/conversation'`, styles in `@momo-framework/ui/conversation.css`.
