Wires a control of your own to the `MField` around it: id, `aria-describedby`, invalid, disabled, required.

```ts
const props = defineProps<{ id?: string, invalid?: boolean, disabled?: boolean, required?: boolean }>()
const field = useField(props)
```

```vue
<input :id="field.id.value" :aria-describedby="field.describedBy.value" :aria-invalid="field.invalid.value || undefined" :disabled="field.disabled.value">
```

- Own props win over the field; without a field the id comes from `useId`.
- Only for a control the kit does not have. Kit controls do this themselves.
- Auto-imported in Nuxt.
