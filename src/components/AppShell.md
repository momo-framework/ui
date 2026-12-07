The frame of the app: navigation, header, content, optional aside.

- One per app, in the layout. `items` takes `NavItem` and `NavGroup` (`{ title, items }`); the shell draws `MNavList` from them.
- `navigation`: `start`, `end`, `top`, `bottom`; `persist="key"` keeps the choice of the person, `MNavigationSwitcher` lets them change it. `rail` collapses the sidebar to icons with labels or icons only; `collapsible`, `v-model:collapsed`.
- `reveal`: `always`, `hover` (shows at the edge), `scroll` (hides while scrolling down). On phones `mobile="drawer"` or `"bottom"`.
- Slots: `brand`, `header` (search), `actions` (bell, profile menu), `footer` of the sidebar, `aside`, `default` for the page.
- `aside` opens and closes with motion when its slot comes and goes. A `MPanel` placed straight in it docks: no frame, the header lines up with the shell header, the body scrolls, the footer stays at the bottom.
- The header and the brand of the sidebar share one height, so their borders form one line.
- On paper only the page prints: the sidebar, the header and the bars stay off it.
