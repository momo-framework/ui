A part of the page with its own preset, colours, density, scheme or direction.

- Use for previews of themes and for a dark sidebar in a light app. The app theme itself is set in the plugin or with `useTheme()`.
- A scope inside a scope starts from the theme of the outer one: `primary` outside and `density` inside give both. `scheme` and `dir` carry on too. A `preset` of its own replaces the theme of the outer scope, its scheme and direction stay.
- Popups of the components inside (`MSelect`, `MMenu`, `MPopover`, `MDialog`, `MTooltip`) move to `body` and keep the theme, scheme and `dir` of the scope, also after the scope changes.
