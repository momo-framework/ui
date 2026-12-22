Default props for every kit component inside it.

- `<MDefaults :values="{ Button: { size: 'sm' }, Input: { size: 'sm' } }">` for a compact toolbar. A prop on the instance still wins. App-wide defaults go in the plugin option `defaults`. TypeScript knows the components and the props that take a default.
