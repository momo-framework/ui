Where toasts appear. Place it once in the app root.

- Show toasts with `useToast().success(title)`, `.error(title, { description })`, `.info`, `.warning`. `placement` sets the corner.
- At most `limit` toasts show at once (3 by default, as in Sonner and notistack), the newest ones. A plain toast pushed out by newer ones closes; an error, a toast with `duration: 0` or with an action waits behind and comes back with its time stopped while it waited.
- The same toast again (tone, title and description, without an action) does not stack: the shown one gets a count, `×2`, and its time starts over.
