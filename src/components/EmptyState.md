What a list or a page shows when there is nothing yet: icon, title, description, action.

- Always give it an icon in the `icon` slot: `<template #icon><MIcon name="lucide:phone" /></template>`.
- `title` says what is missing, `description` what will put it here, the `actions` slot has the button that creates the first item.
- Inside `MDataTable` put it in the `empty` slot. When a filter or search found nothing, say so and offer to reset, instead of the "create the first" text.
