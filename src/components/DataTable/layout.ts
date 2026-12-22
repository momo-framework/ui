export interface ColumnSize {
  key: string
  width?: string
  min?: string
  grow?: number
  priority?: number
}

export interface Room {
  rem: number
  px: number
}

export interface TableLayout<C extends ColumnSize = ColumnSize> {
  need: Room
  gone: C[]
  shown: C[]
}

const SIDE = 2.5
const DEFAULT_SIZE = 8
const SIDE_WIDTH = 'var(--m-table-select-width)'

function roomOf(size: string | undefined): Room | undefined {
  if (size?.endsWith('rem')) {
    return { rem: parseFloat(size), px: 0 }
  }
  return size?.endsWith('px') ? { rem: 0, px: parseFloat(size) } : undefined
}

const needOf = (column: ColumnSize): Room => roomOf(column.width) ?? roomOf(column.min) ?? { rem: DEFAULT_SIZE, px: 0 }
const plus = (a: Room, b: Room, sign = 1): Room => ({ rem: a.rem + sign * b.rem, px: a.px + sign * b.px })

export const remsOf = (room: Room, rootPx: number) => room.rem + room.px / rootPx
export const cssOf = (room: Room) => (room.px === 0 ? `${room.rem}rem` : room.rem === 0 ? `${room.px}px` : `calc(${room.rem}rem + ${room.px}px)`)
export const weightOf = (column: ColumnSize) => (Number.isFinite(column.grow) && (column.grow as number) > 0 ? column.grow as number : 0)

const baseOf = (column: ColumnSize) => (column.width && !column.width.endsWith('%') ? column.width : column.min ?? `${DEFAULT_SIZE}rem`)

export function layoutsOf<C extends ColumnSize>(columns: C[], sides: number): TableLayout<C>[] {
  const removable = columns.filter(column => column.priority).sort((a, b) => (b.priority as number) - (a.priority as number))
  let need = columns.reduce((sum, column) => plus(sum, needOf(column)), { rem: sides * SIDE, px: 0 })
  const layouts: TableLayout<C>[] = [{ need, gone: [], shown: columns }]
  const gone = new Set<C>()
  removable.forEach((column, index) => {
    need = plus(plus(need, { rem: index === 0 ? SIDE : 0, px: 0 }), needOf(column), -1)
    gone.add(column)
    const split: TableLayout<C> = { need, gone: [], shown: [] }
    columns.forEach(c => (gone.has(c) ? split.gone : split.shown).push(c))
    layouts.push(split)
  })
  return layouts
}

export function fitting<C extends ColumnSize>(layouts: TableLayout<C>[], room: number, rootPx = 16): TableLayout<C> {
  return layouts.find(layout => remsOf(layout.need, rootPx) <= room) ?? layouts.at(-1) as TableLayout<C>
}

const totalOf = (layout: TableLayout, sides: number) => [...Array.from({ length: sides + (layout.gone.length ? 1 : 0) }, () => SIDE_WIDTH), ...layout.shown.map(baseOf)].join(' + ')

export const minWidthOf = (layout: TableLayout, sides: number) => `calc(${totalOf(layout, sides)})`

export function widthsOf(layout: TableLayout, sides: number, room: string | null): Map<string, string> {
  const { shown } = layout
  const shares = shown.reduce((sum, column) => sum + weightOf(column), 0)
  if (shares > 0) {
    return new Map(shown.flatMap((column): [string, string][] => {
      const weight = weightOf(column)
      if (!weight) {
        return [[column.key, baseOf(column)]]
      }
      return room ? [[column.key, `calc(${baseOf(column)} + max(0px, ${room} - (${totalOf(layout, sides)})) * ${weight / shares})`]] : []
    }))
  }
  const filler = shown.some(column => !column.width) ? undefined : shown.find(column => column.width?.endsWith('%')) ?? shown[0]
  return new Map(shown.flatMap((column): [string, string][] => (column.width && column !== filler ? [[column.key, column.width]] : [])))
}

export function unmeasuredStyles(layouts: TableLayout[], sides: number, id: string, rootPx = 16): string {
  const columns = (layouts[0] as TableLayout).shown
  const places = new Map(columns.map((column, index) => [column, index]))
  const byKey = new Map(columns.map((column, index) => [column.key, index]))
  const cell = (index: number | undefined) => `[data-col=${id}-${index}]`
  let ceiling: Room | null = null
  return layouts.flatMap((layout, index) => {
    const last = index === layouts.length - 1
    if (!last && ceiling && remsOf(layout.need, rootPx) >= remsOf(ceiling, rootPx)) {
      return []
    }
    const range = [last ? '' : `(min-width: ${cssOf(layout.need)})`, ceiling ? `(not (min-width: ${cssOf(ceiling)}))` : ''].filter(Boolean).join(' and ') || '(min-width: 0)'
    ceiling = layout.need
    const absent = [...layout.gone.map(column => cell(places.get(column))), ...(layout.gone.length ? [] : [`[data-col=${id}-more]`])].map(selector => `${selector} { display: none; }`)
    const widths = [...widthsOf(layout, sides, '100cqi')].map(([key, width]) => `col${cell(byKey.get(key))} { width: ${width}; }`)
    return `@container ${range} { [data-fit=${id}] { min-width: ${minWidthOf(layout, sides)}; } ${[...absent, ...widths].join(' ')} }`
  }).join('\n')
}
