export interface ColumnSize {
  key: string
  width?: string
  min?: string
  grow?: number
  priority?: number
}

export interface TableLayout<C extends ColumnSize = ColumnSize> {
  need: number
  gone: C[]
  shown: C[]
}

const SIDE = 2.5
const DEFAULT_SIZE = 8
const SIDE_WIDTH = 'var(--m-table-select-width)'

function rems(size: string | undefined): number | undefined {
  if (size?.endsWith('rem')) {
    return parseFloat(size)
  }
  return size?.endsWith('px') ? parseFloat(size) / 16 : undefined
}

const needOf = (column: ColumnSize) => rems(column.width) ?? rems(column.min) ?? DEFAULT_SIZE
const baseOf = (column: ColumnSize) => (column.width && !column.width.endsWith('%') ? column.width : column.min ?? `${DEFAULT_SIZE}rem`)

export function layoutsOf<C extends ColumnSize>(columns: C[], sides: number): TableLayout<C>[] {
  const removable = columns.filter(column => column.priority).sort((a, b) => (b.priority as number) - (a.priority as number))
  let need = sides * SIDE + columns.reduce((sum, column) => sum + needOf(column), 0)
  const layouts: TableLayout<C>[] = [{ need, gone: [], shown: columns }]
  removable.forEach((column, index) => {
    need += (index === 0 ? SIDE : 0) - needOf(column)
    const gone = removable.slice(0, index + 1)
    layouts.push({ need, gone: columns.filter(c => gone.includes(c)), shown: columns.filter(c => !gone.includes(c)) })
  })
  return layouts
}

export function fitting<C extends ColumnSize>(layouts: TableLayout<C>[], room: number): TableLayout<C> {
  return layouts.find(layout => layout.need <= room) ?? layouts.at(-1) as TableLayout<C>
}

const totalOf = (layout: TableLayout, sides: number) => [...Array.from({ length: sides + (layout.gone.length ? 1 : 0) }, () => SIDE_WIDTH), ...layout.shown.map(baseOf)].join(' + ')

export const minWidthOf = (layout: TableLayout, sides: number) => `calc(${totalOf(layout, sides)})`

export function widthsOf(layout: TableLayout, sides: number, room: string | null): Map<string, string> {
  const { shown } = layout
  const shares = shown.reduce((sum, column) => sum + (column.grow ?? 0), 0)
  if (shares > 0) {
    return new Map(shown.flatMap((column): [string, string][] => {
      if (!column.grow) {
        return [[column.key, baseOf(column)]]
      }
      return room ? [[column.key, `calc(${baseOf(column)} + max(0px, ${room} - (${totalOf(layout, sides)})) * ${column.grow / shares})`]] : []
    }))
  }
  const filler = shown.some(column => !column.width) ? undefined : shown.find(column => column.width?.endsWith('%')) ?? shown[0]
  return new Map(shown.flatMap((column): [string, string][] => (column.width && column !== filler ? [[column.key, column.width]] : [])))
}

export function unmeasuredStyles(layouts: TableLayout[], sides: number, id: string): string {
  const columns = (layouts[0] as TableLayout).shown
  const cell = (column: ColumnSize) => `[data-col=${id}-${columns.indexOf(column)}]`
  let ceiling = Number.POSITIVE_INFINITY
  return layouts.flatMap((layout, index) => {
    const last = index === layouts.length - 1
    if (!last && layout.need >= ceiling) {
      return []
    }
    const range = [last ? '' : `(min-width: ${layout.need}rem)`, ceiling === Number.POSITIVE_INFINITY ? '' : `(not (min-width: ${ceiling}rem))`].filter(Boolean).join(' and ') || '(min-width: 0)'
    ceiling = Math.min(ceiling, layout.need)
    const absent = [...layout.gone.map(cell), ...(layout.gone.length ? [] : [`[data-col=${id}-more]`])].map(selector => `${selector} { display: none; }`)
    const widths = [...widthsOf(layout, sides, '100cqi')].map(([key, width]) => `col${cell(columns.find(column => column.key === key) as ColumnSize)} { width: ${width}; }`)
    return `@container ${range} { [data-fit=${id}] { min-width: ${minWidthOf(layout, sides)}; } ${[...absent, ...widths].join(' ')} }`
  }).join('\n')
}
