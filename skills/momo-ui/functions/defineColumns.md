Checks the columns of `MDataTable` against the type of the row.

```ts
const columns = defineColumns<Patient>([
  { key: 'name', label: 'Name', sortable: true },
  { key: 'born', label: 'Born', format: (row, value) => value?.toLocaleDateString() },
  { key: 'age', label: 'Age', computed: true, format: row => ageOf(row.born) },
])
```

- `key` is a field of the row, a misspelt one is an error of TypeScript. `value` in `format` has the type of that field.
- A column that is no field of the row says `computed: true` and has a `format`.
