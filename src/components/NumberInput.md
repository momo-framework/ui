A number field with steppers and the number format of the locale.

- `v-model` is a number or `null`. `min`, `max`, `step`, `bigStep` (Page Up and Down), `format` (`Intl.NumberFormatOptions`, for currency or percent). `controls` hides the steppers.
- It reads the digits and the minus sign of the locale (`−12,5` in Russian) and reports the formatted text to screen readers. Groups (`1,234.5`), its own currency and percent signs are read too.
- Anything else (`0x10`, `1e5`, `12a`, a number too long to hold) keeps the last value, leaves the text in place and marks the field invalid; `validity` reports `false`, then `true` once it is corrected.
- Use it for quantities and money; phone numbers and codes stay `MInput`.
