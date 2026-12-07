A surface for one item: title, description, media, body, actions, footer.

- Use for items of a grid (a doctor, a plan) and for stat tiles (`MCard` around `MStat`). A section of a page with a title is `MPanel`.
- `variant`: `outlined`, `elevated`, `filled`. `padding` from the space scale. `orientation="horizontal"` puts media beside the body. `interactive` with `as` a link makes the whole card clickable.
- Slots: `media`, `default`, `actions`, `footer`.
