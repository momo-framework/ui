Shows the result of an action as a toast: `success`, `error`, `info`, `warning`.

```ts
const toast = useToast()
toast.success(t('saved'))
toast.error(t('notSaved'), { description: error.message })
await toast.promise(api.save(form), { loading: t('saving'), success: t('saved'), error: t('notSaved') })
toast.info(t('copied'), { duration: 0, action: { label: t('undo'), onClick: undo } })
```

- A toast closes after 2 seconds; `duration: 0` keeps it until the user closes it.
- Under the pointer or the focus the countdown stops and later resumes with the time that was left.
- Every method returns the id for `dismiss(id)`. A repeat of a shown toast returns the id of that toast and raises its `count`.
- `shown` holds the toasts on screen, at most `showAtMost(n)` of them; `MToastViewport limit` sets it. Plain toasts beyond the limit close, the waiting ones (an error, `duration: 0`, an action) keep their place in `toasts`.
- `promise(task, { loading, success, error })` shows one card that waits for a promise and then tells its result; `success` and `error` take a text or a function of the result. It returns the promise, so the caller still handles the failure.
- Every app on the page has its own queue. A toast added in a store or a plain function goes to the app installed last.
- Nothing shows without one `MToastViewport` in the app root.
- Auto-imported in Nuxt.
