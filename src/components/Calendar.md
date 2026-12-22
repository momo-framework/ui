A month grid to pick one date, always visible. Values are ISO strings `YYYY-MM-DD`.

- Use inside a page or popover where the calendar stays open (a schedule). A field that opens a calendar is `MDatePicker`.
- `min`, `max`, `unavailable(date)` limit the choice; `firstDay` (0 is Sunday, 1 is Monday; without it the week starts on the day of the locale); `startView="years"` for birth dates. The title zooms out to months and years; there the arrows walk the cells with one tab stop.
- `v-model` holds the date; `pick` fires on every click. `autofocus` puts the focus on the chosen day when the calendar appears.
- `today` marks another day as today. Without it the day comes from `timeZone` of the plugin, then from the clock of the person; set `timeZone` when a server draws the page.
