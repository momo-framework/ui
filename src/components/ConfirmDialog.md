The dialog behind `useConfirm()`. Place it once in the app root.

- Ask with `const confirm = useConfirm()` and `if (await confirm({ title, description, tone: 'negative', confirmLabel }))`. It resolves `false` on cancel or Escape.
- Do not build your own confirm dialog for a yes/no question.
