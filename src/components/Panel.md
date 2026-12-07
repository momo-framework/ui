A titled section of a page: a heading, a description, actions in the header, a body, a footer.

- Use to group a block of a page (a table with its title, a form section). Items in a grid are `MCard`.
- Header buttons in the `actions` slot; `flush` removes the body padding for a table that fills the panel. `level` sets the heading level.
- `fill` inside `MContainer fill`: the panel takes the whole height, its body scrolls, the header and the footer stay.
- `aside` for settings pages: the title, the description and the actions stand on the left, the body and the footer in a box on the right; on a narrow screen the box goes under the title. Every section of one settings page is `aside`, so their edges line up.
