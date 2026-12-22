The button. Variants `solid`, `soft`, `outline`, `ghost`, `link`; tones; sizes `sm`, `md`, `lg`.

- One `solid` `primary` button per area for the main action; secondary actions `soft` or `outline`; actions inside rows and toolbars `ghost`.
- Destructive: `tone="negative"`. `loading` shows a spinner and keeps the width. `disabled` for an action that cannot run now.
- Icons: `icon="lucide:plus"` before the text and `trailing-icon` after it, a name or a component. The `leading` and `trailing` slots win over them. Icon only: `icon` without text plus `aria-label`, the button becomes square; without a name the kit warns in the console.
- `as="a"` or `as` a router link component for navigation; `type="submit"` inside a form. `block` stretches to the width.
