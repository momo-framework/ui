export type CellValue = string | number | null | undefined

export interface ColumnFilter {
  options: { value: string, label: string }[]
  multiple?: boolean
}

export interface ColumnLook {
  label: string
  sortable?: boolean
  align?: 'start' | 'center' | 'end'
  width?: string
  min?: string
  grow?: number
  hideLabel?: boolean
  priority?: number
  filter?: ColumnFilter
}

export interface Column<Row> extends ColumnLook {
  key: string
  computed?: boolean
  format?(row: Row, value: unknown): CellValue
}

export type FieldColumn<Row> = { [Key in keyof Row & string]: ColumnLook & { key: Key, computed?: false, format?(row: Row, value: Row[Key]): CellValue } }[keyof Row & string]

export type ComputedColumn<Row> = ColumnLook & { key: string, computed: true, format(row: Row): CellValue }

export function defineColumns<Row extends object>(columns: (FieldColumn<Row> | ComputedColumn<Row>)[]): Column<Row>[] {
  return columns as Column<Row>[]
}
