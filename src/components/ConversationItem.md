One conversation in a list of chats: always two lines of the same height, whatever the text.

- First line: `title` and `time` (`datetime` is the machine value). Second line: a `status` dot (`statusLabel` names it), `author` before a one-line `preview` cut with an ellipsis, and the `unread` count (`unreadLabel` is read out; more than 99 shows "99+").
- `icon` (`iconLabel`) sits on the avatar for the channel; `avatar` is the name for the initials when it differs from the title, `avatarSrc` a picture.
- `active` marks the open conversation (`aria-current`); an unread conversation is bold. `as` is `button` by default; pass a router link with `to` to make it a link.
- Import: `import { ConversationItem } from '@momo-framework/ui/conversation'`, styles in `@momo-framework/ui/conversation.css`.
