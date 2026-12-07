A flex column or row with a gap from the space scale: the main layout tool.

- `direction="row"` for a row; `gap`, `align`, `justify`, `wrap`, `inline`. Use it instead of margins and flex in your own CSS.
- `grow` stretches the stack down to the bottom of the shell: every column on the way to it from the main area of `MAppShell` grows too. A paged list puts its pager last in a growing stack, so the pager stands at the bottom of the window on a short page.
