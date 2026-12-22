Default props of the components of the kit, checked by TypeScript.

```ts
export const defaults = defineDefaults({
  Button: { variant: 'outline', size: 'sm' },
  Input: { size: 'sm' },
})

app.use(MomoUI, { defaults })
```

- The editor lists the components and the props that take a default. A misspelt size is an error.
- A component of your own joins through `interface DefaultProps` of `@momo-framework/ui`.
