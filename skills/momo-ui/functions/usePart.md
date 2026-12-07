Gives the parts of a component of your own `data-scope`, `data-part`, state attributes and the `pt` pass-through, like the kit components.

```ts
const props = defineProps<{ pt?: PassThrough, unstyled?: boolean }>()
const part = usePart('patient-card', props)
```

```vue
<div v-bind="part('root', { selected })"><span v-bind="part('title')" /></div>
```

- State `{ selected: true }` becomes `data-selected`.
- The root gets the class `m-<scope>` unless unstyled.
- Only for components built on top of the kit.
