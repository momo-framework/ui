Asks the user to confirm an action and resolves to `true` or `false`.

```ts
const confirm = useConfirm()

async function remove(row: Patient) {
  if (!(await confirm({ title: t('remove.title'), description: row.name, confirmLabel: t('remove.yes'), tone: 'negative' }))) {
    return
  }
  await api.remove(row.id)
}
```

- Call `useConfirm()` in setup, the returned function anywhere later.
- `tone: 'negative'` for anything that deletes or cannot be undone.
- A new question while one is open answers the old one with `false`. `useConfirm({ busy: 'queue' })` lets the new one wait instead.
- Without one mounted `MConfirmDialog` in the app root the promise rejects with an error that says so.
- Auto-imported in Nuxt.
