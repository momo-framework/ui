A Ctrl/⌘+K window that finds and runs commands.

- `commands`: `PaletteCommand[]`; `run` fires with the chosen one. `shortcut` sets the key (`k` by default, `false` turns it off); `v-model:open` to open it from a button. The shortcut is the physical key, so it works on Russian and Armenian layouts.
- Server search: `filtering="server"` shows `commands` as given; it emits `search` with the text on each change and `''` on opening. With the default `filtering="local"` the palette filters by itself, ignores case and accents and still emits `search`. `v-model:query` holds the text, `loading` shows a spinner and holds back "Nothing found".
- `virtual` draws only the commands in view, for lists of thousands. PageUp and PageDown move by ten commands, screen readers hear the position from `aria-posinset`.
- `description` of a command is a second muted line under its label, such as a phone or a card number.
- `icon` of a command is drawn before its label (a name like `lucide:user`, icon data or a component). The window stands at the top of the screen and shows the keys under the list.
