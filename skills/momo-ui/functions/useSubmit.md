Sends once, waits, and keeps the error of the last try.

```ts
const { pending, message, submit, retry } = useSubmit(() => api.book(visit.value))
```

```vue
<MForm :values="visit" :disabled="pending" @submit="submit()">
  <MAlert v-if="message" tone="negative" :title="message"><MButton @click="retry">Try again</MButton></MAlert>
  <MButton type="submit" :loading="pending">Book</MButton>
</MForm>
```

- A second press while the first one waits does nothing. `submit` resolves to `true` when it was sent, `false` otherwise, and never rejects.
- `retry` repeats the last call with the same arguments, `forget` hides the error. `error` is what was thrown, `message` is the words for the person: "Could not send. Try again." or the answer of `message(error)` from the options.
