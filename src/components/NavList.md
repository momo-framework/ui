A list of navigation links with icons, badges, nested children and active state.

- Usually drawn by `MAppShell` from `items`. On its own for a settings sidebar: `items` (`NavItem[]` with `id`, `label`, `to`, `icon`, `badge`, `exact`, `children`) or `groups`.
- An open section is kept by `id`, then by `to` or `href`, then by place, never by `label`: two items named "Settings" keep their state after a change of language.
- `orientation` vertical or horizontal; collapsed shells show tooltips.
