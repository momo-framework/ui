Rows of things of one kind, each with an icon, a title, a line under it and actions on the end: devices of an account, connected services.

- `items`: `ListItem[]` (`{ key, title, description?, icon? }`); the list is generic, so an item may carry its own fields and the slots `title`, `description` and `actions` get it back as `{ item }` for a badge beside the title, a relative time, a button.
- Use instead of a table when a row is read as a whole and has no columns to compare; a list that grows and pages is an `MDataTable`.
