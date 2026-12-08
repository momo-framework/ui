A Ctrl/⌘+K window that finds and runs commands.

- `commands`: `PaletteCommand[]`; `run` fires with the chosen one. `shortcut` sets the key (`k` by default, `false` turns it off); `v-model:open` to open it from a button. The shortcut is the physical key, so it works on Russian and Armenian layouts.
- Server search: bind `@search` and the palette shows `commands` as given; it emits `search` with the text on each change and `''` on opening. `v-model:query` holds the text, `loading` shows a spinner and holds back "Nothing found".
- `description` of a command is a second muted line under its label, such as a phone or a card number.
- `icon` of a command is drawn before its label (a name like `lucide:user`, icon data or a component). The window stands at the top of the screen and shows the keys under the list.
