A dropdown to choose one or several values from a known list.

- `options`: `SelectOption[]` with `value`, `label`, `description`, `disabled`, `group`. `multiple` makes `v-model` an array. `searchable` adds a search box; `clearable` a reset.
- Records of the app go in as they are with `value-key` and `label-key`: `<MSelect v-model="code" :options="countries" value-key="code" label-key="name" />`. The model keeps the type of `code`, the slots get the record. `description`, `disabled` and `group` of a record are read too.
- `chips` with `multiple` shows the choice as chips inside the field, in the order picked: a cross on each chip and Backspace take one off. From the keyboard the left arrow walks the chips, Delete or Backspace removes the current one and a live region names it. Slot `chip` (`option`) draws the text of a chip; the cross stays the kit's.
- `placeholder` like "Choose". Put it in `MField`. Slots `option` and `value` for rich rows.
- Options from the server as the person types: `MCombobox`. A list that opens with its first page and searches on the server as the person types: `MSelect` with `filtering="server"` and a `search` listener (it then shows `options` as they come) and `v-model:open` to ask for them only once it opens. With `filtering="local"` (default) a `search` listener only hears the text, for analytics. Local search ignores case and accents: `cafe` finds `Café`.
- The list is as wide as the field; a description stops at two lines. For a narrow field whose list needs room (a country code), pass `popup-width` (a CSS length), never a style from the app.
- `virtual` draws only the options in view, for lists of thousands. Arrows, Home, End and the search still walk every option; screen readers hear the position from `aria-posinset`.
- Slot `footer` (gets `close`) stands under the list and stays in view while it scrolls: a link to the page where the list is kept, instead of a hint that names the menu path.
