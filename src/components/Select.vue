<script setup lang="ts" generic="T extends OptionValue, Row extends object = object, ValueKey extends keyof Row & string = never, Multiple extends boolean = false">
import { computed, nextTick, ref, useId, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { vRipple } from '../directives/ripple.ts'
import { useConfig, useT } from '../state/kit.ts'
import { searchText } from '../lib/search.ts'
import { readOptions } from '../lib/options.ts'
import type { OptionOf, OptionValue, SelectOption, ValueOf } from '../lib/options.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { inheritFieldSize, useField } from '../state/field.ts'
import { useFloating } from '../composables/floating.ts'
import { onPhone, onTouch, useSheet } from '../composables/sheet.ts'
import { useDefaults } from '../state/defaults.ts'
import { composing } from '../lib/keys.ts'
import { inlineStep } from '../composables/direction.ts'
import { useScopeAttrs } from '../state/theme-scope.ts'
import { usePart } from '../pt.ts'
import { useVirtual } from '../composables/virtual.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'
import ScrollBars from './ScrollBars.vue'
import Tag from './Tag.vue'
import OverlayTransition from './OverlayTransition.vue'
import VisuallyHidden from './VisuallyHidden.vue'
import SystemGlyph from './SystemGlyph.vue'

const props = withDefaults(defineProps<({
  options: SelectOption<T>[]
  valueKey?: undefined
  labelKey?: undefined
} | {
  options: Row[]
  valueKey: ValueKey
  labelKey: keyof Row & string
}) & {
  multiple?: Multiple & boolean
  chips?: boolean
  placeholder?: string
  searchable?: boolean
  clearable?: boolean
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  ariaLabel?: string
  ariaLabelledby?: string
  pt?: PassThrough<'root' | 'trigger' | 'value' | 'chips' | 'chip' | 'unpick' | 'placeholder' | 'clear' | 'icon' | 'popup' | 'header' | 'title' | 'close' | 'search' | 'listbox' | 'group' | 'option' | 'check' | 'description' | 'empty' | 'footer' | 'spacer'>
  popupWidth?: string
  virtual?: boolean
  filtering?: 'local' | 'server'
  unstyled?: boolean
}>(), { size: undefined, invalid: undefined, disabled: undefined, required: undefined, filtering: 'local' })

type Value = ValueOf<T, Row, ValueKey>
type Option = OptionOf<T, Row, ValueKey>

const model = defineModel<Multiple extends true ? Value[] : Value | null>({ default: null as never })

const emit = defineEmits<{ search: [query: string] }>()

defineSlots<{
  option?: (props: { option: Option, selected: boolean, active: boolean }) => unknown
  value?: (props: { selected: Option[] }) => unknown
  chip?: (props: { option: Option }) => unknown
  empty?: () => unknown
  footer?: (props: { close: () => void }) => unknown
}>()

const ui = useDefaults('Select', props, { size: 'md' as ControlSize }, inheritFieldSize())
const part = usePart('select', props)
const themeAttrs = useScopeAttrs()
const t = useT()
const config = useConfig()
const field = useField(props)
const labelledBy = computed(() => props.ariaLabelledby ?? (props.ariaLabel ? undefined : field.labelledBy.value))
const listId = useId()

const open = defineModel<boolean>('open', { default: false })
const query = ref('')
const active = ref(-1)
const keyed = ref(false)
const searching = ref(false)
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const popup = ref<HTMLElement>()
const search = ref<HTMLInputElement>()

const { style, placement: side } = useFloating(trigger, popup, open, () => ({ topLayer: !part.unstyled.value, placement: 'bottom-start', matchWidth: true, width: props.popupWidth }))
const title = ref<string>()
const { keepTap } = useSheet(popup, () => title.value !== undefined)
useDismiss(open, () => [root.value, popup.value], (reason) => {
  if (reason === 'outside') {
    keepTap()
  }
  close(reason === 'escape')
})

const chipped = computed(() => Boolean(props.multiple && props.chips))
const given = computed(() => readOptions<T, Row>(props.options, props.valueKey, props.labelKey))
const choices = computed(() => given.value.options)
const origin = (option: SelectOption<T>) => given.value.origin(option) as Option
const values = computed<T[]>(() => {
  const value = model.value as T | T[] | null
  return Array.isArray(value) ? value : value === null ? [] : [value]
})

function pick(value: T | T[] | null) {
  model.value = value as typeof model.value
}

const picked = computed(() => new Set(values.value))
const byValue = computed(() => new Map(choices.value.map(o => [o.value, o])))
const fromModel = () => values.value.flatMap((v) => {
  const option = byValue.value.get(v)
  return option ? [option] : []
})
const selected = computed(() => (chipped.value || !props.multiple ? fromModel() : choices.value.filter(o => picked.value.has(o.value))))
const haystacks = computed(() => {
  const locale = config.i18n.locale.value
  return new Map(choices.value.map(o => [o, searchText(`${o.label} ${o.description ?? ''}`, locale)]))
})
function shown(options: SelectOption<T>[]): SelectOption<T>[] {
  const q = searchText(query.value.trim(), config.i18n.locale.value)
  if (q === '' || props.filtering === 'server') {
    return options
  }
  const known = haystacks.value
  return options.filter(o => (known.get(o) ?? searchText(`${o.label} ${o.description ?? ''}`, config.i18n.locale.value)).includes(q))
}
const visible = computed(() => shown(choices.value))
const groups = computed(() => {
  const out: { name: string | undefined, items: { option: SelectOption<T>, index: number }[] }[] = []
  visible.value.forEach((option, index) => {
    const last = out.at(-1)
    if (last && last.name === option.group) {
      last.items.push({ option, index })
    }
    else {
      out.push({ name: option.group, items: [{ option, index }] })
    }
  })
  return out
})

type Line = { kind: 'group', name: string, key: string } | { kind: 'option', option: SelectOption<T>, index: number, key: string }

const lines = computed<Line[]>(() => groups.value.flatMap((group, at): Line[] => [
  ...(group.name ? [{ kind: 'group' as const, name: group.name, key: `group:${at}` }] : []),
  ...group.items.map(({ option, index }) => ({ kind: 'option' as const, option, index, key: `option:${typeof option.value}:${String(option.value)}` })),
]))
const lineOf = computed(() => new Map(lines.value.flatMap((line, at) => (line.kind === 'option' ? [[line.index, at] as const] : []))))
const listbox = ref<HTMLElement>()
const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual) && open.value,
  count: () => lines.value.length,
  scroller: () => popup.value,
  list: () => listbox.value,
  keys: () => lines.value.map(line => line.key),
  estimate: 36,
})
const drawn = computed(() => lines.value.slice(virtualizer.range.value.start, virtualizer.range.value.end))

const optionId = (index: number) => `${listId}-${index}`

watch(query, (value) => {
  active.value = visible.value.findIndex(o => !o.disabled)
  emit('search', value)
  scrollToActive()
}, { flush: 'sync' })

watch(choices, (_, before) => {
  const was = shown(before)[active.value]?.value
  const list = visible.value
  const kept = list.findIndex(o => !o.disabled && o.value === was)
  const chosen = list.findIndex(o => !o.disabled && picked.value.has(o.value))
  active.value = kept >= 0 ? kept : chosen >= 0 ? chosen : list.findIndex(o => !o.disabled)
  if (open.value) {
    scrollToActive()
  }
})

function nameOfField(): string {
  const label = labelledBy.value ? document.getElementById(labelledBy.value) : trigger.value?.labels[0]
  const texts = label ? [...label.childNodes].filter(node => node.nodeType !== Node.COMMENT_NODE).map(node => String(node.textContent).trim()) : []
  return texts.find(Boolean) ?? t('select')
}

async function show() {
  title.value = onPhone() ? props.ariaLabel ?? nameOfField() : undefined
  open.value = true
  query.value = ''
  const first = visible.value.findIndex(o => !o.disabled && picked.value.has(o.value))
  active.value = first >= 0 ? first : visible.value.findIndex(o => !o.disabled)
  await nextTick()
  if (props.searchable && !onTouch()) {
    search.value?.focus()
  }
  scrollToActive()
}

function close(refocus = true) {
  open.value = false
  searching.value = false
  if (refocus) {
    trigger.value?.focus({ preventScroll: true })
  }
}

function choose(option: SelectOption<T>) {
  if (option.disabled) {
    return
  }
  if (props.multiple) {
    pick(picked.value.has(option.value)
      ? values.value.filter(v => v !== option.value)
      : [...values.value, option.value])
  }
  else {
    pick(option.value)
    close()
  }
}

const chipAt = ref(-1)
const told = ref('')

function unpick(option: SelectOption<T>) {
  pick(values.value.filter(v => v !== option.value))
  told.value = t('chip_removed', { label: option.label })
}

function pointChip(index: number) {
  chipAt.value = index
  const option = selected.value[index]
  told.value = option ? t('chip_current', { label: option.label, position: index + 1, total: selected.value.length }) : ''
}

function chipKey(event: KeyboardEvent): boolean {
  const count = selected.value.length
  const step = inlineStep(event, trigger.value)
  if (step !== 0 && (chipAt.value >= 0 || step < 0)) {
    event.preventDefault()
    const next = chipAt.value < 0 ? count - 1 : chipAt.value + step
    pointChip(next >= count ? -1 : Math.max(0, next))
    return true
  }
  if ((event.key === 'Backspace' || event.key === 'Delete') && count) {
    event.preventDefault()
    const at = chipAt.value >= 0 ? chipAt.value : count - 1
    unpick(selected.value[at] as SelectOption<T>)
    chipAt.value = chipAt.value < 0 || count === 1 ? -1 : Math.min(event.key === 'Backspace' ? Math.max(0, at - 1) : at, count - 2)
    return true
  }
  chipAt.value = -1
  return false
}

function clear() {
  pick(props.multiple ? [] : null)
  trigger.value?.focus({ preventScroll: true })
}

function move(step: number) {
  const list = visible.value
  if (list.every(o => o.disabled)) {
    return
  }
  let index = active.value
  for (let i = 0; i < list.length; i++) {
    index = (index + step + list.length) % list.length
    if (!list[index]?.disabled) {
      break
    }
  }
  active.value = index
  scrollToActive()
}

function edge(last: boolean) {
  const list = visible.value
  const step = last ? -1 : 1
  let index = last ? list.length - 1 : 0
  while (index >= 0 && index < list.length && list[index]?.disabled) {
    index += step
  }
  active.value = index < list.length ? index : -1
  scrollToActive()
}

let typed = ''
let typedAt = 0

function typeahead(key: string) {
  const now = Date.now()
  typed = now - typedAt > 600 ? key : typed + key
  typedAt = now
  const list = visible.value
  const cycling = [...typed].every(char => char === typed[0])
  const needle = (cycling ? key : typed).toLocaleLowerCase()
  const from = cycling ? active.value + 1 : Math.max(active.value, 0)
  for (let step = 0; step < list.length; step++) {
    const index = (from + step) % list.length
    const option = list[index] as SelectOption<T>
    if (!option.disabled && option.label.toLocaleLowerCase().startsWith(needle)) {
      active.value = index
      scrollToActive()
      return
    }
  }
}

function onKey(event: KeyboardEvent) {
  if (composing(event)) {
    return
  }
  keyed.value = true
  const option = visible.value[active.value]
  if (chipped.value && !open.value && event.currentTarget === trigger.value && chipKey(event)) {
    return
  }
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      event.preventDefault()
      if (!open.value) {
        void show()
      }
      else {
        move(event.key === 'ArrowDown' ? 1 : -1)
      }
      break
    case 'Home':
    case 'End':
      if (open.value && !props.searchable) {
        event.preventDefault()
        edge(event.key === 'End')
      }
      break
    case 'Enter':
    case ' ':
      if (event.key === ' ' && searching.value) {
        return
      }
      event.preventDefault()
      if (!open.value) {
        void show()
      }
      else if (option) {
        choose(option)
      }
      break
    case 'Tab':
      if (open.value) {
        close(false)
      }
      break
    default:
      if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) {
        break
      }
      if (!props.searchable) {
        typeahead(event.key)
      }
      else if (open.value && !searching.value) {
        search.value?.focus()
      }
  }
}

function point(index: number, disabled?: boolean) {
  if (!disabled) {
    active.value = index
    keyed.value = false
  }
}

function scrollToActive() {
  virtualizer.scrollTo(lineOf.value.get(active.value) ?? -1)
  void nextTick(() => {
    popup.value?.querySelector(`#${CSS.escape(optionId(active.value))}`)?.scrollIntoView({ block: 'nearest' })
  })
}

const mounted = useMounted()
</script>

<template>
  <div ref="root" v-bind="part('root', { size: ui.size, open, invalid: field.invalid.value, disabled: field.disabled.value, multiple, chips: chipped })">
    <button
      :id="field.id.value"
      ref="trigger"
      v-bind="part('trigger')"
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-controls="open ? listId : undefined"
      :aria-activedescendant="open && !searching && active >= 0 ? optionId(active) : undefined"
      :aria-invalid="field.invalid.value ? 'true' : undefined"
      :aria-required="field.required.value ? 'true' : undefined"
      :aria-label="ariaLabel"
      :aria-labelledby="labelledBy"
      :aria-describedby="[field.describedBy.value, chipped && selected.length ? `${listId}-chips` : ''].filter(Boolean).join(' ') || undefined"
      :disabled="field.disabled.value"
      @click="open ? close(false) : show()"
      @keydown="onKey"
      @blur="chipAt = -1"
    >
      <span v-if="chipped && selected.length" v-bind="part('chips')">
        <Tag v-for="(option, at) in selected" :key="String(option.value)" v-bind="part('chip', { current: at === chipAt })" size="sm" :disabled="field.disabled.value" :unstyled="unstyled">
          <slot name="chip" :option="origin(option)">{{ option.label }}</slot>
          <template v-if="!field.disabled.value" #trailing>
            <span v-bind="part('unpick')" aria-hidden="true" @click.stop="unpick(option)"><SystemGlyph name="clear" /></span>
          </template>
        </Tag>
      </span>
      <span v-else-if="selected.length" v-bind="part('value')">
        <slot name="value" :selected="selected.map(origin)">{{ selected.map(o => o.label).join(', ') }}</slot>
      </span>
      <span v-else v-bind="part('placeholder')">{{ placeholder ?? t('select') }}</span>
      <span v-bind="part('icon')"><SystemGlyph name="expand" /></span>
    </button>
    <button
      v-if="clearable && selected.length && !field.disabled.value"
      v-bind="part('clear')"
      type="button"
      :aria-label="t('clear')"
      @click="clear"
    >
      <SystemGlyph name="clear" />
    </button>

    <template v-if="chipped">
      <VisuallyHidden v-if="selected.length" :id="`${listId}-chips`" :unstyled="unstyled">{{ t('chips_hint') }}</VisuallyHidden>
      <VisuallyHidden as="p" aria-live="polite" :unstyled="unstyled">{{ told }}</VisuallyHidden>
    </template>
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="select" :placement="side">
        <div v-if="open" ref="popup" v-bind="{ ...themeAttrs, ...part('popup', { multiple, sheet: title !== undefined }) }" :class="part.styled('m-select-popup')" :style="style">
          <div v-if="title !== undefined" v-bind="part('header')">
            <span v-bind="part('title')" aria-hidden="true">{{ title }}</span>
            <button v-bind="part('close')" type="button" :aria-label="t('close')" @click="close()">
              <SystemGlyph name="close" />
            </button>
          </div>
          <input
            v-if="searchable"
            ref="search"
            v-model="query"
            v-bind="part('search')"
            type="search"
            role="combobox"
            :aria-controls="listId"
            aria-expanded="true"
            aria-autocomplete="list"
            :aria-activedescendant="active >= 0 ? optionId(active) : undefined"
            :placeholder="t('search')"
            :aria-label="t('search')"
            @focus="searching = true"
            @blur="searching = false"
            @keydown="onKey"
          />
          <ul :id="listId" ref="listbox" v-bind="part('listbox')" role="listbox" :aria-label="ariaLabel" :aria-labelledby="labelledBy" :aria-multiselectable="multiple ? 'true' : undefined" tabindex="-1">
            <li v-if="virtualizer.before.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.before.value}px` }" />
            <template v-for="line in drawn" :key="line.key">
              <li v-if="line.kind === 'group'" v-bind="part('group')" role="presentation">{{ line.name }}</li>
              <li
                v-else
                :id="optionId(line.index)"
                v-bind="part('option', { active: line.index === active, keyed: keyed && line.index === active, selected: picked.has(line.option.value), disabled: line.option.disabled })"
                v-ripple
                role="option"
                :aria-setsize="virtual ? visible.length : undefined"
                :aria-posinset="virtual ? line.index + 1 : undefined"
                :aria-selected="picked.has(line.option.value)"
                :aria-disabled="line.option.disabled ? 'true' : undefined"
                @pointermove="point(line.index, line.option.disabled)"
                @pointerdown.prevent
                @click="choose(line.option)"
              >
                <slot name="option" :option="origin(line.option)" :selected="picked.has(line.option.value)" :active="line.index === active">
                  <span v-bind="part('check')" aria-hidden="true">
                    <SystemGlyph v-if="picked.has(line.option.value)" name="check" />
                  </span>
                  <span>
                    {{ line.option.label }}
                    <span v-if="line.option.description" v-bind="part('description')" :title="line.option.description">{{ line.option.description }}</span>
                  </span>
                </slot>
              </li>
            </template>
            <li v-if="virtualizer.after.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.after.value}px` }" />
            <li v-if="visible.length === 0" v-bind="part('empty')" role="presentation">
              <slot name="empty">{{ query ? t('no_results') : t('no_options') }}</slot>
            </li>
          </ul>
          <div v-if="$slots.footer" v-bind="part('footer')" @pointerdown.prevent>
            <slot name="footer" :close="() => close(false)" />
          </div>
          <ScrollBars v-if="!part.unstyled.value" />
        </div>
      </OverlayTransition>
    </Teleport>
  </div>
</template>
