A drop zone and a file picker with limits of type, size and count.

- `v-model` is `File[]`. `accept`, `maxBytes`, `maxFiles`, `multiple`. Refused files come in `refuse`; show the reason.
- Upload the files yourself after the choice. `useUploads()` keeps a queue with progress, a cancel and a retry for each file.
