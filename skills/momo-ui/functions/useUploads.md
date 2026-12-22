A queue that sends files one after another or several at once, with a cancel and a retry for each.

```ts
const { uploads, busy, add, cancel, retry, remove } = useUploads(
  (file, { signal, progress }) => api.upload(file, { signal, onProgress: progress }),
  { parallel: 2 },
)
```

```vue
<MFileUpload :model-value="[]" multiple @update:model-value="add" />
<div v-for="upload in uploads" :key="upload.id">
  <MProgress :value="upload.progress" :label="upload.file.name" />
  <MButton v-if="upload.state === 'sending'" @click="cancel(upload)">Cancel</MButton>
  <MButton v-if="upload.state === 'failed'" @click="retry(upload)">Try again</MButton>
</div>
```

- The app sends the file its own way and passes the percent to `progress`. `cancel` aborts the `signal` of one file, the others go on.
- `state` is `waiting`, `sending`, `done`, `failed` or `canceled`; `result` is what the promise gave, `error` is why it failed. `parallel` is 3 by default. A page that goes away aborts what is left.
