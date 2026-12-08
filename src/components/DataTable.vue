<script setup lang="ts" generic="Row extends object, Key extends string | number = string | number">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useConfig, useT } from '../config.ts'
import { usePart } from '../pt.ts'
import { useVirtual } from '../composables/virtual.ts'
import { useRowDrag } from './DataTable.drag.ts'
import type { PassThrough } from '../pt.ts'
import Checkbox from './Checkbox.vue'
import { ICON } from '../icons/lucide.ts'
import Icon from './Icon.vue'
import Menu from './Menu.vue'
import type { MenuItem } from './Menu.vue'
import Skeleton from './Skeleton.vue'
import VisuallyHidden from './VisuallyHidden.vue'

export interface Column<R> {
  key: string
  label: string
  sortable?: boolean
  align?: 'start' | 'center' | 'end'
  width?: string
  hideLabel?: boolean
  priority?: number
  filter?: ColumnFilter
  format?(row: R): string | number | null | undefined
}

export interface ColumnFilter {
  options: { value: string, label: string }[]
  multiple?: boolean
}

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
  pt?: PassThrough<'root' | 'table' | 'head' | 'headerRow' | 'header' | 'sort' | 'filter' | 'body' | 'row' | 'cell' | 'select' | 'handle' | 'grip' | 'empty' | 'loading' | 'expand' | 'toggle' | 'detailsRow' | 'details' | 'detailsList' | 'detail' | 'spacer'>
  unstyled?: boolean
}>(), { selectable: 'none', sorting: 'local', density: 'normal', loadingRows: 5 })

const selection = defineModel<Key[]>('selection', { default: () => [] })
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
const value = (row: Row, column: Column<Row>) => (column.format ? column.format(row) : field(row, column.key))

const draft = shallowRef<Row[] | null>(null)
const body = useTemplateRef<HTMLElement>('body')

watch(() => props.rows, () => {
  draft.value = null
})

const shown = computed(() => {
  if (draft.value) {
    return draft.value
  }
  if (props.reorderable || props.sorting === 'server' || !sort.value) {
    return props.rows
  }
  const { key, direction } = sort.value
  const column = props.columns.find(c => c.key === key)
  const collator = new Intl.Collator(config.i18n.locale.value, { numeric: true, sensitivity: 'base' })
  const read = (row: Row) => (column ? value(row, column) : field(row, key))

  return [...props.rows].sort((a, b) => {
    const [x, y] = [read(a), read(b)]
    if (x === null || x === undefined || x === '') {
      return 1
    }
    if (y === null || y === undefined || y === '') {
      return -1
    }
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y))
    return direction === 'asc' ? order : -order
  })
})

const SIDE = 2.5
const DEFAULT_WIDTH = 8
const root = useTemplateRef<HTMLElement>('root')
const room = ref(Number.POSITIVE_INFINITY)
const scrolls = ref(false)
const expanded = shallowRef<Key[]>([])
let watcher: ResizeObserver | undefined

onMounted(() => {
  if (typeof ResizeObserver === 'undefined') {
    return
  }
  const element = root.value as HTMLElement
  const table = element.firstElementChild as Element
  watcher = new ResizeObserver((entries) => {
    const frame = entries.find(entry => entry.target !== table)
    room.value = frame ? frame.contentRect.width : room.value
    scrolls.value = element.scrollWidth > element.clientWidth
  })
  watcher.observe(element)
  watcher.observe(table)
})

onBeforeUnmount(() => watcher?.disconnect())

function rems(width: string | undefined): number {
  if (width?.endsWith('rem')) {
    return parseFloat(width)
  }
  if (width?.endsWith('px')) {
    return parseFloat(width) / 16
  }
  return DEFAULT_WIDTH
}

const hidden = computed(() => {
  if (room.value === Number.POSITIVE_INFINITY) {
    return []
  }
  const remPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  const sides = (props.selectable === 'multiple' ? SIDE : 0) + (props.reorderable ? SIDE : 0)
  let need = sides + props.columns.reduce((sum, column) => sum + rems(column.width), 0)
  const gone: Column<Row>[] = []
  for (const column of props.columns.filter(c => c.priority).sort((a, b) => (b.priority as number) - (a.priority as number))) {
    if (need * remPx <= room.value) {
      break
    }
    need += gone.length ? 0 : SIDE
    need -= rems(column.width)
    gone.push(column)
  }
  return props.columns.filter(column => gone.includes(column))
})
const visible = computed(() => props.columns.filter(column => !hidden.value.includes(column)))
const filler = computed(() => {
  const columns = visible.value
  if (columns.some(column => !column.width)) {
    return undefined
  }
  return (columns.find(column => column.width?.endsWith('%')) ?? columns[0])?.key
})
const widthOf = (column: Column<Row>) => (column.width && column.key !== filler.value ? { width: column.width } : undefined)

function toggleDetails(row: Row) {
  const key = keyOf(row)
  expanded.value = opened.value.has(key) ? expanded.value.filter(k => k !== key) : [...expanded.value, key]
}

const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual),
  count: () => shown.value.length,
  scroller: () => root.value,
  list: () => body.value,
  estimate: 40,
})
const windowed = computed(() => {
  const { start, end } = virtualizer.range.value
  return shown.value.slice(start, end).map((row, at) => ({ row, index: start + at }))
})

const keys = computed(() => shown.value.map(keyOf))
const shownKeys = computed(() => new Set(keys.value))
const signature = computed(() => keys.value.join('\u0000'))
const settled = ref(false)
watch(() => props.loading, loading => settled.value ||= !loading, { immediate: true })
const chosen = computed(() => new Set(selection.value))
const opened = computed(() => new Set(expanded.value))
const allSelected = computed(() => keys.value.length > 0 && keys.value.every(k => chosen.value.has(k)))
const someSelected = computed(() => !allSelected.value && keys.value.some(k => chosen.value.has(k)))
const span = computed(() => visible.value.length + (props.selectable === 'multiple' ? 1 : 0) + (props.reorderable ? 1 : 0) + (hidden.value.length ? 1 : 0))

const minWidth = computed(() => {
  const parts = visible.value.map(column => column.width && !column.width.endsWith('%') ? column.width : '8rem')
  if (hidden.value.length) {
    parts.push('2.5rem')
  }
  if (props.selectable === 'multiple') {
    parts.unshift('2.5rem')
  }
  if (props.reorderable) {
    parts.unshift('2.5rem')
  }
  return `calc(${parts.join(' + ')})`
})

function toggleSort(column: Column<Row>) {
  const current = sort.value?.key === column.key ? sort.value.direction : null
  sort.value = current === null ? { key: column.key, direction: 'asc' } : current === 'asc' ? { key: column.key, direction: 'desc' } : null
}

function chosenOf(column: Column<Row>): string[] {
  return filters.value[column.key] ?? []
}

function choose(column: Column<Row>, values: string[]): void {
  const rest = Object.fromEntries(Object.entries(filters.value).filter(([key]) => key !== column.key))
  filters.value = values.length ? { ...rest, [column.key]: values } : rest
}

function filterItems(column: Column<Row>, filter: ColumnFilter): MenuItem[] {
  const chosen = chosenOf(column)
  if (filter.multiple) {
    return [
      ...filter.options.map(option => ({
        label: option.label,
        kind: 'checkbox' as const,
        checked: chosen.includes(option.value),
        onSelect: () => choose(column, chosen.includes(option.value) ? chosen.filter(v => v !== option.value) : [...chosen, option.value]),
      })),
      { label: t('filter_clear'), separated: true, disabled: chosen.length === 0, onSelect: () => choose(column, []) },
    ]
  }
  return [
    { label: t('filter_all'), kind: 'radio' as const, checked: chosen.length === 0, onSelect: () => choose(column, []) },
    ...filter.options.map(option => ({ label: option.label, kind: 'radio' as const, checked: chosen[0] === option.value, onSelect: () => choose(column, [option.value]) })),
  ]
}

function ariaSort(column: Column<Row>) {
  if (!column.sortable) {
    return undefined
  }
  return sort.value?.key === column.key ? (sort.value.direction === 'asc' ? 'ascending' : 'descending') : 'none'
}

function toggleAll(on: boolean | unknown[]) {
  selection.value = on ? [...new Set([...selection.value, ...keys.value])] : selection.value.filter(k => !shownKeys.value.has(k))
}

function toggleRow(row: Row, on: boolean | unknown[]) {
  const key = keyOf(row)
  selection.value = on ? [...selection.value, key] : selection.value.filter(k => k !== key)
}

function onRowClick(row: Row, event: MouseEvent) {
  if ((event.target as HTMLElement).closest('a, button, input, label, select, textarea, [role="menuitem"]')) {
    return
  }
  activate(row, event)
}

function moved(list: Row[], key: Key, to: number): Row[] {
  const next = [...list]
  const from = next.findIndex(row => keyOf(row) === key)
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

function commit(list: Row[]) {
  draft.value = list
  emit('reorder', list.map(keyOf))
}

const keyByText = computed(() => new Map(shown.value.map(row => [String(keyOf(row)), keyOf(row)] as const)))

const drag = useRowDrag<Key>({
  rows: () => (body.value ? [...body.value.querySelectorAll<HTMLElement>(':scope > tr[data-part="row"]')] : []),
  keyOf: row => keyByText.value.get(row.dataset.key as string) as Key,
  order: () => shown.value.map(keyOf),
  drop: (key, to) => {
    commit(moved(shown.value, key, to))
    tell(key)
  },
})

const told = ref('')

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
  await nextTick()
  body.value?.querySelector<HTMLElement>(`[data-part="grip"][data-key="${CSS.escape(String(key))}"]`)?.focus()
}

function activate(row: Row, event: MouseEvent | KeyboardEvent) {
  if (props.selectable === 'single') {
    selection.value = [keyOf(row)]
  }
  emit('rowClick', row, event)
}
</script>

<template>
  <div ref="root" v-bind="part('root', { density, loading, sticky: stickyHeader, striped, clickable, reordering: drag.dragging.value !== null, settling: drag.settling.value !== null, instant: drag.instant.value, scrolls })" :tabindex="scrolls ? 0 : undefined" :role="scrolls ? 'region' : undefined" :aria-label="scrolls ? label : undefined">
    <table v-bind="part('table')" :style="{ minWidth }" :aria-label="label" :aria-busy="loading ? 'true' : undefined" :aria-rowcount="virtual ? shown.length + 1 : undefined">
      <colgroup>
        <col v-if="reorderable" style="width: var(--m-table-select-width)" />
        <col v-if="selectable === 'multiple'" style="width: var(--m-table-select-width)" />
        <col v-for="column in visible" :key="column.key" :style="widthOf(column)" />
        <col v-if="hidden.length" style="width: var(--m-table-select-width)" />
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
              @update:model-value="toggleAll"
            />
          </th>
          <template v-for="column in visible" :key="column.key">
            <td v-if="!column.label && !$slots[`header-${column.key}`]" v-bind="part('header', { align: column.align ?? 'start', blank: true })" />
            <th
              v-else
              v-bind="part('header', { align: column.align ?? 'start', sortable: column.sortable, sorted: sort?.key === column.key ? sort.direction : undefined, filtered: chosenOf(column).length > 0 })"
              scope="col"
              :aria-sort="ariaSort(column)"
            >
              <button v-if="column.sortable" v-bind="part('sort')" type="button" @click="toggleSort(column)">
                <slot :name="`header-${column.key}`" :column="column">{{ column.label }}</slot>
                <Icon :name="sort?.key === column.key ? (sort.direction === 'asc' ? ICON.chevronUp : ICON.chevronDown) : ICON.chevronsUpDown" />
              </button>
              <slot v-else :name="`header-${column.key}`" :column="column">
                <VisuallyHidden v-if="column.hideLabel" :unstyled="unstyled">{{ column.label }}</VisuallyHidden>
                <template v-else>{{ column.label }}</template>
              </slot>
              <Menu v-if="column.filter" :items="filterItems(column, column.filter)" :label="t('filter_column', { column: column.label })" placement="bottom-start" :unstyled="unstyled">
                <template #trigger="{ props: trigger }">
                  <button v-bind="{ ...trigger, ...part('filter', { active: chosenOf(column).length > 0 }) }" type="button" :aria-label="t('filter_column', { column: column.label })">
                    <Icon :name="ICON.listFilter" />
                  </button>
                </template>
              </Menu>
            </th>
          </template>
          <td v-if="hidden.length" v-bind="part('expand')" />
        </tr>
      </thead>
      <tbody ref="body" v-enter="{ preset: 'fade', replay: signature }" v-bind="part('body')">
        <template v-if="loading && !settled && rows.length === 0">
          <tr v-for="n in loadingRows" :key="`loading-${n}`" v-bind="part('loading')">
            <td v-for="c in span" :key="c" v-bind="part('cell')"><Skeleton :unstyled="unstyled" /></td>
          </tr>
        </template>
        <tr v-else-if="rows.length === 0">
          <td :colspan="span" v-bind="part('empty')">
            <slot name="empty">{{ t('empty') }}</slot>
          </td>
        </tr>
        <template v-else>
          <tr v-if="virtualizer.before.value > 0" v-bind="part('spacer')" aria-hidden="true" :style="{ height: `${virtualizer.before.value}px` }"><td :colspan="span" /></tr>
          <template v-for="{ row, index } in windowed" :key="String(keyOf(row))">
            <tr
              v-bind="part('row', { selected: chosen.has(keyOf(row)), dragging: drag.dragging.value === keyOf(row), settling: drag.settling.value === keyOf(row) })"
              :data-key="reorderable ? String(keyOf(row)) : undefined"
              :style="reorderable ? drag.shift(keyOf(row)) : undefined"
              :aria-rowindex="virtual ? index + 2 : undefined"
              :aria-selected="selectable !== 'none' ? chosen.has(keyOf(row)) : undefined"
              :tabindex="clickable ? 0 : undefined"
              @click="onRowClick(row, $event)"
              @keydown.enter.self.prevent="clickable && activate(row, $event)"
            >
              <td v-if="reorderable" v-bind="part('handle')">
                <button
                  v-bind="part('grip')"
                  type="button"
                  :data-key="String(keyOf(row))"
                  :aria-label="t('move_row')"
                  :title="t('move_row')"
                  @pointerdown="drag.grab(keyOf(row), $event)"
                  @keydown.up.prevent="step(row, -1)"
                  @keydown.down.prevent="step(row, 1)"
                >
                  <Icon :name="ICON.gripVertical" />
                </button>
              </td>
              <td v-if="selectable === 'multiple'" v-bind="part('select')">
                <Checkbox
                  :model-value="chosen.has(keyOf(row))"
                  :aria-label="t('select_row')"
                  :unstyled="unstyled"
                  @update:model-value="toggleRow(row, $event)"
                />
              </td>
              <td
                v-for="column in visible"
                :key="column.key"
                v-bind="part('cell', { align: column.align ?? 'start' })"
              >
                <slot :name="`cell-${column.key}`" :row="row" :value="value(row, column)" :index="index">
                  <bdi>{{ value(row, column) ?? '' }}</bdi>
                </slot>
              </td>
              <td v-if="hidden.length" v-bind="part('expand')">
                <button
                  v-bind="part('toggle', { open: opened.has(keyOf(row)) })"
                  type="button"
                  :aria-expanded="opened.has(keyOf(row))"
                  :aria-label="t('more_columns')"
                  :title="t('more_columns')"
                  @click.stop="toggleDetails(row)"
                >
                  <Icon :name="ICON.chevronDown" />
                </button>
              </td>
            </tr>
            <tr v-if="hidden.length && opened.has(keyOf(row))" v-bind="part('detailsRow')">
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
    <VisuallyHidden v-if="reorderable" as="p" aria-live="assertive" :unstyled="unstyled">{{ told }}</VisuallyHidden>
  </div>
</template>
