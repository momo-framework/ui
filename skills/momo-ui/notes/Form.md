A `form` that checks every `MField` inside it before it sends.

- `@submit` fires only when every field is right. Otherwise `@invalid` fires with `[{ name, message }]` in the order of the page, every field shows its error and the focus goes to the first wrong control.
- A field takes part when it has `:value` and `required` or `:rules`. A rule is `(value) => string | true`: the string is the error. An empty value (`''`, `null`, `[]`, `false`) only fails `required`, so rules see real values.
- `disabled` turns off every field inside and the checks, for the time the form is sending. `reset` (a `type="reset"` button or the exposed `reset()`) hides the errors again. The exposed `validate()` returns the problems without sending.
- Errors from the server go to the `error` prop of the field; they show at once and win over the rules.
