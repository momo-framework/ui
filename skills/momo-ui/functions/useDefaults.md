Resolves props of a component of your own against `MDefaults` and the `defaults` of the plugin.

```ts
const props = defineProps<{ size?: 'sm' | 'md' }>()
const resolved = useDefaults('PatientBadge', props, { size: 'md' })
```

- Order: own prop, the nearest `MDefaults`, the plugin `defaults`, then the fallback.
- Add `interface DefaultProps { PatientBadge: { size?: 'sm' | 'md' } }` in `declare module '@momo-framework/ui'`, and `defaults` accepts the component.
- Only for components built on top of the kit.
