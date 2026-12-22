Keeps the choice of a table with pages of the server: the rows picked one by one, or the whole result without a few.

```ts
const { selection, except, count, request, chooseAll, clear } = useSelection<number>(() => page.total)

async function archive() {
  await api.archive({ ...request.value, filter: filter.value })
  clear()
}
```

```vue
<MSelectionBar :count="count" :total="page.total" @all="chooseAll" @clear="clear" />
<MDataTable v-model:selection="selection" v-model:except="except" :rows="page.rows" selectable="multiple" />
```

- `except` is `null` while rows are picked one by one. After `chooseAll` it is the list of rows taken out, and it lives through a change of the page.
- `request` is `{ only }` or `{ except }`: send it with the filter, so the server works on the same result.
- Call `clear()` when the filter or the search changes: the exceptions belong to one result.
