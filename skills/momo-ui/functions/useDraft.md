Tells the `MField` around your own control that its text cannot be read yet, so the form does not send the last good value.

```ts
const text = ref('')
const unread = ref(false)
const emit = defineEmits<{ validity: [valid: boolean] }>()
useDraft(
  () => (unread.value ? 'Enter a code like AB-12' : null),
  () => {
    text.value = model.value ?? ''
    unread.value = false
  },
  valid => emit('validity', valid),
  () => input.value,
  () => typing.value,
)
```

- The first function returns the message or `null`. While it returns a message, the field shows it and `MForm` refuses the submit.
- The second puts the text back from the model. The form calls it on reset.
- The third hears every change between readable and unreadable.
- The fourth, optional, names the element that gets the focus after a refused submit. Without it the form focuses the element with the id of the field.
- The fifth, optional, keeps the message off the screen while it returns `true`, for a text that is still being typed. `MForm` refuses the submit all the same and shows the message then.
- `useDraft` leaves the field when the control unmounts. Without a field around it, it only reports the changes.
- Kit controls with typed text (`MDatePicker`, `MTimePicker`, `MNumberInput`, `MDurationInput`) do this themselves.
