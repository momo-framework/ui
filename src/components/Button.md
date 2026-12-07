The button. Variants `solid`, `soft`, `outline`, `ghost`, `link`; tones; sizes `sm`, `md`, `lg`.

- One `solid` `primary` button per area for the main action; secondary actions `soft` or `outline`; actions inside rows and toolbars `ghost`.
- Destructive: `tone="negative"`. `loading` shows a spinner and keeps the width. `disabled` for an action that cannot run now.
- Icons in `leading` and `trailing` slots: `<template #leading><MIcon name="lucide:plus" /></template>`. Icon only: `square` plus `aria-label`.
- `as="a"` or `as` a router link component for navigation; `type="submit"` inside a form. `block` stretches to the width.
