<script setup lang="ts" generic="Row extends object, Key extends string | number = string | number">
import { useEnterMotion } from '../../motion/enter.ts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'
import { useConfig, useT } from '../../state/kit.ts'
import { usePart } from '../../pt.ts'
import { useVirtual } from '../../composables/virtual.ts'
import { useRowDrag } from './drag.ts'
import { warnOnce } from '../../state/warn-once.ts'
import { fitting, layoutsOf, minWidthOf, unmeasuredStyles, widthsOf } from './layout.ts'
import type { Column, ColumnFilter } from './columns.ts'
import type { PassThrough } from '../../pt.ts'
import Checkbox from '../Checkbox.vue'
import SystemGlyph from '../SystemGlyph.vue'
import * as ICON from '../../icons/glyphs.ts'
import Icon from '../Icon.vue'
import Menu from '../Menu.vue'
import type { MenuItem } from '../Menu.vue'
import ScrollBars from '../ScrollBars.vue'
import Skeleton from '../Skeleton.vue'
import VisuallyHidden from '../VisuallyHidden.vue'

export interface Sort {
  key: string
  direction: 'asc' | 'desc'
}

const props = withDefaults(defineProps<{
  rows: Row[]
  columns: Column<Row>[]
  rowKey: object extends Row ? string : keyof Row & string
  selectable?: 'none' | 'single' | 'multiple'
  sorting?: 'local' | 'server'
  density?: 'compact' | 'normal' | 'relaxed'
  loading?: boolean
  loadingRows?: number
  stickyHeader?: boolean
  striped?: boolean
  clickable?: boolean
  reorderable?: boolean
  virtual?: boolean
  label?: string
  pt?: PassThrough<'root' | 'table' | 'head' | 'headerRow' | 'header' | 'label' | 'sort' | 'filter' | 'body' | 'row' | 'cell' | 'select' | 'handle' | 'grip' | 'empty' | 'loading' | 'expand' | 'toggle' | 'detailsRow' | 'details' | 'detailsList' | 'detail' | 'spacer'>
  unstyled?: boolean
}>(), { selectable: 'none', sorting: 'local', density: 'normal', loadingRows: 5 })

const selection = defineModel<Key[]>('selection', { default: () => [] })
const except = defineModel<Key[] | null>('except', { default: null })
const sort = defineModel<Sort | null>('sort', { default: null })
const filters = defineModel<Record<string, string[]>>('filters', { default: () => ({}) })

const emit = defineEmits<{ rowClick: [row: Row, event: MouseEvent | KeyboardEvent], reorder: [keys: Key[]] }>()

defineSlots<{
  [key: `cell-${string}`]: (props: { row: Row, value: unknown, index: number }) => unknown
  [key: `header-${string}`]: (props: { column: Column<Row> }) => unknown
  empty?: () => unknown
}>()

const part = usePart('table', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const t = useT()
const config = useConfig()

const field = (row: Row, key: string): unknown => (row as Record<string, unknown>)[key]
const keyOf = (row: Row) => field(row, props.rowKey) as Key
const value = (row: Row, column: Column<Row>) => (column.format ? column.format(row, field(row, column.key)) : field(row, column.key))

const draft = shallowRef<Row[] | null>(null)
const body = useTemplateRef<HTMLElement>('body')

watch(() => props.rows, () => {
  draft.value = null
}, { deep: 1 })

const sortsLocally = computed(() => !props.reorderable && props.sorting === 'local')

watch(() => Boolean(props.reorderable && props.sorting === 'local' && sort.value), (both) => {
  if (both) {
    warnOnce('table-reorder-sort', '[Momo] MDataTable with `reorderable` keeps the order of the rows: a local `sort` is not applied. Use `sorting="server"` to sort elsewhere.')
  }
}, { immediate: true })

const blank = (cell: unknown) => cell === null || cell === undefined || cell === ''

const shown = computed(() => {
  if (draft.value) {
    return draft.value
  }
  if (!sortsLocally.value || !sort.value) {
    return props.rows
  }
  const { key, direction } = sort.value
  const column = props.columns.find(c => c.key === key)
  const collator = new Intl.Collator(config.i18n.locale.value, { numeric: true, sensitivity: 'base' })
  const read = (row: Row) => (column ? value(row, column) : field(row, key))
  const sign = direction === 'asc' ? 1 : -1

  return props.rows
    .map(row => ({ row, cell: read(row) }))
    .sort(({ cell: x }, { cell: y }) => {
      if (blank(x) || blank(y)) {
        return Number(blank(x)) - Number(blank(y))
      }
      return sign * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)))
    })
    .map(entry => entry.row)
})

const id = useId()
const measured = ref(false)
const root = useTemplateRef<HTMLElement>('root')
const room = ref(Number.POSITIVE_INFINITY)
const scrolls = ref(false)
const tall = ref(false)
const reachable = computed(() => scrolls.value || tall.value)
const expanded = shallowRef<Key[]>([])
let watcher: ResizeObserver | undefined

function roomIn(element: HTMLElement): number {
  const style = getComputedStyle(element)
  const exact = parseFloat(style.width) - parseFloat(style.borderInlineStartWidth) - parseFloat(style.borderInlineEndWidth)
  return Math.abs(exact - element.clientWidth) < 1 ? exact : element.clientWidth
}

onMounted(() => {
  const element = root.value as HTMLElement
  measured.value = true
  room.value = roomIn(element) || room.value
  if (typeof ResizeObserver === 'undefined') {
    return
  }
  const table = element.querySelector('table') as Element
  watcher = new ResizeObserver((entries) => {
    const frame = entries.find(entry => entry.target !== table)
    room.value = frame ? frame.contentRect.width : room.value
    scrolls.value = element.scrollWidth > element.clientWidth
    tall.value = element.scrollHeight > element.clientHeight
  })
  watcher.observe(element)
  watcher.observe(table)
})

onBeforeUnmount(() => watcher?.disconnect())

const sides = computed(() => (props.selectable === 'multiple' ? 1 : 0) + (props.reorderable ? 1 : 0))
const layouts = computed(() => layoutsOf(props.columns, sides.value))
const layout = computed(() => {
  if (room.value === Number.POSITIVE_INFINITY) {
    return layouts.value[0] as (typeof layouts.value)[number]
  }
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  return fitting(layouts.value, room.value / rem, rem)
})
const hidden = computed(() => layout.value.gone)
const visible = computed(() => layout.value.shown)
const fluid = computed(() => !measured.value && props.columns.some(column => column.priority || column.grow))
const collapses = computed(() => hidden.value.length > 0 || (fluid.value && layouts.value.length > 1))
const styles = computed(() => (fluid.value ? unmeasuredStyles(layouts.value, sides.value, id) : ''))
const widths = computed(() => widthsOf(layout.value, sides.value, room.value === Number.POSITIVE_INFINITY ? null : `${room.value}px`))
const minWidth = computed(() => (fluid.value ? undefined : minWidthOf(layout.value, sides.value)))
const widthOf = (column: Column<Row>) => (fluid.value ? undefined : { width: widths.value.get(column.key) })
const mark = (name: number | string) => (fluid.value ? `${id}-${name}` : undefined)

const titled = shallowRef<Element | null>(null)

function unfold(event: PointerEvent) {
  const cell = (event.target as Element).closest<HTMLElement>('[data-part="cell"], [data-part="header"]')
  if (cell === titled.value) {
    return
  }
  titled.value?.removeAttribute('title')
  titled.value = null
  const cut = cell && [cell, ...cell.querySelectorAll('[data-part="label"]')].some(element => element.scrollWidth > element.clientWidth)
  if (cut && !cell.hasAttribute('title')) {
    cell.title = (cell.textContent as string).trim()
    titled.value = cell
  }
}

function toggleDetails(row: Row) {
  const key = keyOf(row)
  expanded.value = opened.value.has(key) ? expanded.value.filter(k => k !== key) : [...expanded.value, key]
}

const keys = computed(() => shown.value.map(keyOf))
const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual),
  count: () => shown.value.length,
  scroller: () => root.value,
  list: () => body.value,
  keys: () => keys.value,
  starts: ':scope > tr[data-part="row"]',
  estimate: 40,
})
const windowed = computed(() => {
  const { start, end } = virtualizer.range.value
  return shown.value.slice(start, end).map((row, at) => ({ row, index: start + at }))
})

const shownKeys = computed(() => new Set(keys.value))
const replays = computed(() => config.motion !== false && !part.unstyled.value && typeof window !== 'undefined')
const replay = computed(() => (replays.value ? keys.value.map(key => `${typeof key}:${key}`).join('\u0000') : undefined))
const openedAt = computed(() => (hidden.value.length === 0 || opened.value.size === 0 ? [] : shown.value.flatMap((row, index) => (opened.value.has(keyOf(row)) ? [index] : []))))
const rowIndexOf = (index: number) => 2 + index + openedAt.value.filter(at => at < index).length
const rowCount = computed(() => shown.value.length + openedAt.value.length + 1)
const settled = ref(false)
watch(() => props.loading, loading => settled.value ||= !loading, { immediate: true })
const listed = computed(() => new Set(except.value ?? selection.value))
const isChosen = (key: Key) => listed.value.has(key) === (except.value === null)
const opened = computed(() => new Set(expanded.value))
const allSelected = computed(() => keys.value.length > 0 && keys.value.every(isChosen))
const someSelected = computed(() => !allSelected.value && keys.value.some(isChosen))
const tracks = computed(() => [
  ...(props.reorderable ? ['handle'] : []),
  ...(props.selectable === 'multiple' ? ['select'] : []),
  ...visible.value.map((_, index) => index),
  ...(collapses.value ? ['more'] : []),
])
const span = computed(() => (fluid.value ? tracks.value.length - (layouts.value.at(-1) as (typeof layouts.value)[number]).gone.length : tracks.value.length))

function toggleSort(column: Column<Row>) {
  const current = sort.value?.key === column.key ? sort.value.direction : null
  sort.value = current === null ? { key: column.key, direction: 'asc' } : current === 'asc' ? { key: column.key, direction: 'desc' } : null
}

function chosenOf(column: Column<Row>): string[] {
  return filters.value[column.key] ?? []
}

function sortable(column: Column<Row>): boolean {
  return Boolean(column.sortable) && (props.sorting === 'server' || !props.reorderable)
}

function choose(column: Column<Row>, values: string[]): void {
  const rest = Object.fromEntries(Object.entries(filters.value).filter(([key]) => key !== column.key))
  filters.value = values.length ? { ...rest, [column.key]: values } : rest
}

function filterItems(column: Column<Row>, filter: ColumnFilter): MenuItem[] {
  const chosen = chosenOf(column)
  const picked = new Set(chosen)
  if (filter.multiple) {
    return [
      ...filter.options.map(option => ({
        label: option.label,
        kind: 'checkbox' as const,
        checked: picked.has(option.value),
        onSelect: () => choose(column, picked.has(option.value) ? chosen.filter(v => v !== option.value) : [...chosen, option.value]),
      })),
      { label: t('filter_clear'), separated: true, disabled: chosen.length === 0, onSelect: () => choose(column, []) },
    ]
  }
  return [
    { label: t('filter_all'), kind: 'radio' as const, checked: chosen.length === 0, onSelect: () => choose(column, []) },
    ...filter.options.map(option => ({ label: option.label, kind: 'radio' as const, checked: chosen[0] === option.value, onSelect: () => choose(column, [option.value]) })),
  ]
}

const filterMenus = computed(() => new Map(visible.value.flatMap(column => (column.filter ? [[column.key, filterItems(column, column.filter)] as const] : []))))

function ariaSort(column: Column<Row>) {
  if (!sortable(column)) {
    return undefined
  }
  return sort.value?.key === column.key ? (sort.value.direction === 'asc' ? 'ascending' : 'descending') : 'none'
}

function setChosen(rowKeys: Key[], on: boolean) {
  const changed = new Set(rowKeys)
  if (except.value === null) {
    selection.value = on ? [...new Set([...selection.value, ...rowKeys])] : selection.value.filter(key => !changed.has(key))
  }
  else {
    except.value = on ? except.value.filter(key => !changed.has(key)) : [...new Set([...except.value, ...rowKeys])]
  }
}

const OWN_ACTIVATION = 'a, button, input, label, select, textarea, summary, [role="button"], [role="link"], [role="menuitem"], [role="checkbox"], [role="switch"], [role="textbox"], [contenteditable]:not([contenteditable="false"]), [data-row-click="ignore"]'

function onRowClick(row: Row, event: MouseEvent) {
  if ((event.target as HTMLElement).closest(OWN_ACTIVATION)) {
    return
  }
  activate(row, event)
}

const current = ref<Key | null>(null)
const entryRow = computed(() => (current.value !== null && shownKeys.value.has(current.value) ? current.value : keyOf(shown.value[0] as Row)))

function walkRows(event: KeyboardEvent) {
  const moves: Record<string, (at: number, last: number) => number> = { ArrowDown: at => at + 1, ArrowUp: at => at - 1, Home: () => 0, End: (_, last) => last }
  const move = moves[event.key]
  if (!move || event.target !== event.currentTarget) {
    return
  }
  event.preventDefault()
  const rowsInBody = [...(body.value as HTMLElement).querySelectorAll<HTMLElement>(':scope > tr[data-part="row"]')]
  const at = rowsInBody.indexOf(event.currentTarget as HTMLElement)
  const next = rowsInBody[Math.min(rowsInBody.length - 1, Math.max(0, move(at, rowsInBody.length - 1)))] as HTMLElement
  current.value = textKeys.value.get(next.dataset.row as string) as Key
  next.focus()
}

function moved(list: Row[], key: Key, to: number): Row[] | null {
  const next = [...list]
  const from = next.findIndex(row => keyOf(row) === key)
  if (from < 0) {
    return null
  }
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

function commit(list: Row[] | null): boolean {
  if (list === null) {
    return false
  }
  draft.value = list
  emit('reorder', list.map(keyOf))
  return true
}

const keyText = (key: Key) => `${typeof key === 'number' ? 'n' : 's'}${key}`
const textKeys = computed(() => new Map(shown.value.map(row => [keyText(keyOf(row)), keyOf(row)] as const)))

const drag = useRowDrag<Key>({
  rows: () => (body.value ? [...body.value.querySelectorAll<HTMLElement>(':scope > tr[data-part="row"]')] : []),
  keyOf: row => textKeys.value.get(row.dataset.row as string) as Key,
  order: () => keys.value,
  drop: (key, to) => {
    if (commit(moved(shown.value, key, to))) {
      tell(key)
    }
  },
})

const told = ref('')
const picking = ref<Key | null>(null)

async function focusGrip(key: Key) {
  await nextTick()
  body.value?.querySelector<HTMLElement>(`[data-part="grip"][data-row="${CSS.escape(keyText(key))}"]`)?.focus()
}

function pick(row: Row) {
  const key = keyOf(row)
  if (drag.moved()) {
    return
  }
  const held = picking.value
  if (held === null) {
    picking.value = key
    told.value = t('row_picked')
    return
  }
  picking.value = null
  if (held === key) {
    told.value = ''
    return
  }
  if (commit(moved(shown.value, held, keys.value.indexOf(key)))) {
    tell(held)
    void focusGrip(held)
  }
}

function tell(key: Key) {
  const list = shown.value
  told.value = t('row_moved', { position: list.findIndex(row => keyOf(row) === key) + 1, total: list.length })
}

async function step(row: Row, by: -1 | 1) {
  const key = keyOf(row)
  const list = shown.value
  const to = list.findIndex(r => keyOf(r) === key) + by
  if (to < 0 || to >= list.length) {
    return
  }
  commit(moved(list, key, to))
  tell(key)
  await focusGrip(key)
}

function activate(row: Row, event: MouseEvent | KeyboardEvent) {
  current.value = keyOf(row)
  if (props.selectable === 'single') {
    selection.value = [keyOf(row)]
  }
  emit('rowClick', row, event)
}
</script>

<template>
  <div ref="root" v-bind="part('root', { density, loading, sticky: stickyHeader, striped, clickable, reordering: drag.dragging.value !== null, settling: drag.settling.value !== null, instant: drag.instant.value, scrolls, fluid })" :tabindex="reachable ? 0 : undefined" :role="reachable ? 'region' : undefined" :aria-label="reachable ? label : undefined" @pointerover="unfold">
    <component :is="'style'" v-if="styles">{{ styles }}</component>
    <table v-bind="part('table')" :data-fit="fluid ? id : undefined" :style="{ minWidth }" :aria-label="label" :aria-busy="loading ? 'true' : undefined" :aria-rowcount="virtual ? rowCount : undefined">
      <colgroup>
        <col v-if="reorderable" style="width: var(--m-table-select-width)" />
        <col v-if="selectable === 'multiple'" style="width: var(--m-table-select-width)" />
        <col v-for="(column, index) in visible" :key="column.key" :data-col="mark(index)" :style="widthOf(column)" />
        <col v-if="collapses" :data-col="mark('more')" style="width: var(--m-table-select-width)" />
      </colgroup>
      <thead v-bind="part('head')">
        <tr v-bind="part('headerRow')" :aria-rowindex="virtual ? 1 : undefined">
          <td v-if="reorderable" v-bind="part('handle')" />
          <th v-if="selectable === 'multiple'" v-bind="part('select')" scope="col">
            <Checkbox
              :model-value="allSelected"
              :indeterminate="someSelected"
              :disabled="keys.length === 0"
              :aria-label="t('select_all')"
              :unstyled="unstyled"
              @update:model-value="setChosen(keys, Boolean($event))"
            />
          </th>
          <template v-for="(column, at) in visible" :key="column.key">
            <td v-if="!column.label && !$slots[`header-${column.key}`]" :data-col="mark(at)" v-bind="part('header', { align: column.align ?? 'start', blank: true })" />
            <th
              v-else
              v-bind="part('header', { align: column.align ?? 'start', sortable: sortable(column), sorted: sortable(column) && sort?.key === column.key ? sort.direction : undefined, filtered: chosenOf(column).length > 0 })"
              scope="col"
              :data-col="mark(at)"
              :aria-sort="ariaSort(column)"
            >
              <button v-if="sortable(column)" v-bind="part('sort')" type="button" @click="toggleSort(column)">
                <span v-bind="part('label')"><slot :name="`header-${column.key}`" :column="column">{{ column.label }}</slot></span>
                <Icon :name="sort?.key === column.key ? (sort.direction === 'asc' ? ICON.chevronUp : ICON.chevronDown) : ICON.chevronsUpDown" />
              </button>
              <slot v-else :name="`header-${column.key}`" :column="column">
                <VisuallyHidden v-if="column.hideLabel" :unstyled="unstyled">{{ column.label }}</VisuallyHidden>
                <span v-else v-bind="part('label')">{{ column.label }}</span>
              </slot>
              <Menu v-if="column.filter" :items="filterMenus.get(column.key) as MenuItem[]" :label="t('filter_column', { column: column.label })" placement="bottom-start" :unstyled="unstyled">
                <template #trigger="{ props: trigger }">
                  <button v-bind="{ ...trigger, ...part('filter', { active: chosenOf(column).length > 0 }) }" type="button" :aria-label="t('filter_column', { column: column.label })">
                    <Icon :name="ICON.funnel" />
                  </button>
                </template>
              </Menu>
            </th>
          </template>
          <td v-if="collapses" :data-col="mark('more')" v-bind="part('expand')" />
        </tr>
      </thead>
      <tbody ref="body" v-enter="{ preset: 'fade', replay }" v-bind="part('body')">
        <template v-if="loading && !settled && rows.length === 0">
          <tr v-for="n in loadingRows" :key="`loading-${n}`" v-bind="part('loading')">
            <td v-for="track in tracks" :key="track" :data-col="mark(track)" v-bind="part('cell')"><Skeleton :unstyled="unstyled" /></td>
          </tr>
        </template>
        <tr v-else-if="rows.length === 0">
          <td :colspan="span" v-bind="part('empty')">
            <slot name="empty">{{ t('empty') }}</slot>
          </td>
        </tr>
        <template v-else>
          <tr v-if="virtualizer.before.value > 0" v-bind="part('spacer')" aria-hidden="true" :style="{ height: `${virtualizer.before.value}px` }"><td :colspan="span" /></tr>
          <template v-for="{ row, index } in windowed" :key="keyOf(row)">
            <tr
              v-bind="part('row', { selected: isChosen(keyOf(row)), dragging: drag.dragging.value === keyOf(row), settling: drag.settling.value === keyOf(row) })"
              :data-key="reorderable ? String(keyOf(row)) : undefined"
              :data-row="reorderable || clickable ? keyText(keyOf(row)) : undefined"
              :style="reorderable ? drag.shift(keyOf(row)) : undefined"
              :aria-rowindex="virtual ? rowIndexOf(index) : undefined"
              :aria-selected="selectable !== 'none' ? isChosen(keyOf(row)) : undefined"
              :tabindex="clickable ? (keyOf(row) === entryRow ? 0 : -1) : undefined"
              @click="onRowClick(row, $event)"
              @keydown.enter.self.prevent="clickable && activate(row, $event)"
              @keydown="clickable && walkRows($event)"
              @focus="clickable && (current = keyOf(row))"
            >
              <td v-if="reorderable" v-bind="part('handle')">
                <button
                  v-bind="part('grip')"
                  type="button"
                  :data-key="String(keyOf(row))"
                  :data-row="keyText(keyOf(row))"
                  :aria-label="t('move_row')"
                  :aria-pressed="picking === keyOf(row)"
                  :title="t('move_row')"
                  @pointerdown="drag.grab(keyOf(row), $event)"
                  @click="pick(row)"
                  @keydown.esc="picking = null"
                  @keydown.up.prevent="step(row, -1)"
                  @keydown.down.prevent="step(row, 1)"
                >
                  <Icon :name="ICON.gripVertical" />
                </button>
              </td>
              <td v-if="selectable === 'multiple'" v-bind="part('select')">
                <Checkbox
                  :model-value="isChosen(keyOf(row))"
                  :aria-label="t('select_row')"
                  :unstyled="unstyled"
                  @update:model-value="setChosen([keyOf(row)], Boolean($event))"
                />
              </td>
              <td
                v-for="(column, at) in visible"
                :key="column.key"
                :data-col="mark(at)"
                v-bind="part('cell', { align: column.align ?? 'start' })"
              >
                <slot :name="`cell-${column.key}`" :row="row" :value="value(row, column)" :index="index">
                  <bdi>{{ value(row, column) ?? '' }}</bdi>
                </slot>
              </td>
              <td v-if="collapses" :data-col="mark('more')" v-bind="part('expand')">
                <button
                  v-bind="part('toggle', { open: opened.has(keyOf(row)) })"
                  type="button"
                  :aria-expanded="opened.has(keyOf(row))"
                  :aria-label="t('more_columns')"
                  :title="t('more_columns')"
                  @click.stop="toggleDetails(row)"
                >
                  <SystemGlyph name="expand" />
                </button>
              </td>
            </tr>
            <tr v-if="hidden.length && opened.has(keyOf(row))" v-bind="part('detailsRow')" :aria-rowindex="virtual ? rowIndexOf(index) + 1 : undefined">
              <td :colspan="span" v-bind="part('details')">
                <dl v-bind="part('detailsList')">
                  <div v-for="column in hidden" :key="column.key" v-bind="part('detail')">
                    <dt>{{ column.label }}</dt>
                    <dd>
                      <slot :name="`cell-${column.key}`" :row="row" :value="value(row, column)" :index="index">
                        <bdi>{{ value(row, column) ?? '' }}</bdi>
                      </slot>
                    </dd>
                  </div>
                </dl>
              </td>
            </tr>
          </template>
          <tr v-if="virtualizer.after.value > 0" v-bind="part('spacer')" aria-hidden="true" :style="{ height: `${virtualizer.after.value}px` }"><td :colspan="span" /></tr>
        </template>
      </tbody>
    </table>
    <ScrollBars v-if="!part.unstyled.value" />
    <VisuallyHidden v-if="reorderable" as="p" aria-live="assertive" :unstyled="unstyled">{{ told }}</VisuallyHidden>
  </div>
</template>
