export type OptionValue = string | number | boolean | null

export interface SelectOption<V> {
  value: V
  label: string
  description?: string
  disabled?: boolean
  group?: string
}

export type OptionOf<T, Row, ValueKey> = [ValueKey] extends [never] ? SelectOption<T> : Row

export type ValueOf<T, Row, ValueKey> = [ValueKey] extends [never] ? T : ValueKey extends keyof Row ? Row[ValueKey] : never

export interface OptionList<T, Row> {
  options: SelectOption<T>[]
  origin(option: SelectOption<T>): SelectOption<T> | Row
}

const text = (value: unknown): string | undefined => (typeof value === 'string' && value !== '' ? value : undefined)

export function readOptions<T, Row extends object>(rows: SelectOption<T>[] | Row[], valueKey?: string, labelKey?: string): OptionList<T, Row> {
  if (valueKey === undefined || labelKey === undefined) {
    return { options: rows as SelectOption<T>[], origin: option => option }
  }
  const origins = new Map<SelectOption<T>, Row>()
  for (const row of rows as Row[]) {
    const from = row as Record<string, unknown>
    origins.set({
      value: from[valueKey] as T,
      label: String(from[labelKey] ?? ''),
      description: text(from.description),
      disabled: from.disabled === true,
      group: text(from.group),
    }, row)
  }
  return { options: [...origins.keys()], origin: option => origins.get(option) as Row }
}
