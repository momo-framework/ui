A scrolling region whose bar lies over the content and takes no width, so nothing moves when the content outgrows the box.

- `maxHeight`, `orientation`, `label` when the region is focusable content. The scrolling stays native: wheel, touch, keys and `scrollIntoView` work as usual, only the bar is drawn by the kit; its thumb is dragged, a press on the track moves there.
- `type`: `hover` (default) shows the bar under the pointer and while scrolling, `scroll` only while scrolling, `always` all the time.
- `scrollbar`: `overlay` (default), `thin` for the native thin bar, `hidden` for none, `native` for the bar of the system. Take a native one only where the element cannot hold a child.
- `MDialog`, `MDataTable`, `MTree`, `MMenu`, `MSelect`, `MCombobox` and `MCommandPalette` scroll with the same bar.
- The colours and the size come from `--m-scrollbar-size`, `--m-scrollbar-inset`, `--m-scrollbar-thumb`, `--m-scrollbar-thumb-hover`, `--m-scrollbar-track`.
