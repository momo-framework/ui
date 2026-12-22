A surface for one item: title, description, media, body, actions, footer.

- Use for items of a grid (a doctor, a plan) and for stat tiles (`MCard` around `MStat`). A section of a page with a title is `MPanel`.
- `variant`: `outlined`, `elevated`, `filled`. `padding` from the space scale. `orientation="horizontal"` puts media beside the body. `href` or `to` puts a link on the title and stretches it over the card: the whole card is clickable, Tab stops on the title, buttons in `actions` and `footer` stay separate. `interactive` alone only styles the card and warns unless `as` is `a` or `button`.
- Slots: `media`, `default`, `actions`, `footer`.
