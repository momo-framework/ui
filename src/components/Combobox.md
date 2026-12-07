A text field that suggests options from the server as the person types.

- Use when options are too many to load (patients, addresses). Listen to `search(query)`, load, pass `options` and `loading`. `debounce` (200 ms) and `minLength` (1) control when `search` fires.
- `v-model` holds the chosen value, `select` fires with the option; `v-model:query` holds the text. `keepQuery` keeps the typed text after a choice.
- Slots: `option` for a rich row, `empty` for no results, `leading` for an icon. A fixed list is `MSelect` with `searchable`.
- The list is as wide as the field; a description stops at two lines. `popup-width` for a narrow field.
- `virtual` draws only the found options in view, when a search can return thousands.
