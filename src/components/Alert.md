An inline message on the page with a tone, an optional title and actions.

- Use for a state of the page the person must notice: an error of loading, a warning about data, a hint before an action. A result of an action that passes is a toast (`useToast`).
- `tone`: `info` (default), `positive`, `warning`, `negative`, `neutral`, `primary`. `dismissible` adds a close button and emits `dismiss`; the parent removes the alert.
- Buttons go in the `actions` slot, a custom icon in `icon`.
