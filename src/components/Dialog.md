A modal dialog or a side sheet, with a focus trap that returns the focus.

- `v-model:open`, `title`, `description`. Buttons in the `#footer` slot: the main action last. `size` `sm` to `xl`. A single `MStack` in the footer takes the whole width: `block` buttons in it stand one under another, the main one first.
- `position="end"` (or `start`) makes a side sheet: filters, a record opened from a list. `center` is the default.
- `dismissible` (default) closes on the backdrop and Escape; turn it off while a form has unsaved changes. `closable` shows the close button. `role="alertdialog"` for a warning.
- A yes/no question is `useConfirm()`, not a dialog of your own.
