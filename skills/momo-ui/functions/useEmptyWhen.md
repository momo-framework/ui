Tells the `MField` around your own control which of its values count as not answered for `required`.

```ts
const model = defineModel<number>({ default: 0 })
useEmptyWhen(() => model.value === 0)
```

- `MForm` treats `false` and `0` as answers: a yes or no question answered with no passes `required`.
- A control whose resting value means "nothing chosen" says so here. `MCheckbox` and `MSwitch` use `false`, `MRating` uses `0`.
- Without a field around the control nothing happens.
