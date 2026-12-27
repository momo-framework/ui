<script setup lang="ts" generic="T extends string | number, Row extends object = object, ValueKey extends keyof Row & string = never">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, useId, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { vRipple } from '../directives/ripple.ts'
import { useT } from '../state/kit.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useFloating } from '../composables/floating.ts'
import { useDefaults } from '../state/defaults.ts'
import { inheritFieldSize, useField } from '../state/field.ts'
import { composing } from '../lib/keys.ts'
import { readOptions } from '../lib/options.ts'
import type { OptionOf, SelectOption, ValueOf } from '../lib/options.ts'
import { useScopeAttrs } from '../state/theme-scope.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { useVirtual } from '../composables/virtual.ts'
import type { ControlSize } from '../scale.ts'
import Button from './Button.vue'
import Input from './Input.vue'
import ScrollBars from './ScrollBars.vue'
import Spinner from './Spinner.vue'
import VisuallyHidden from './VisuallyHidden.vue'
import OverlayTransition from './OverlayTransition.vue'

const props = withDefaults(defineProps<({
  options: SelectOption<T>[]
  valueKey?: undefined
  labelKey?: undefined
  source?: (query: string, signal: AbortSignal) => Promise<SelectOption<T>[]>
} | {
  options: Row[]
  valueKey: ValueKey
  labelKey: keyof Row & string
  source?: (query: string, signal: AbortSignal) => Promise<Row[]>
}) & {
  loading?: boolean
  placeholder?: string
  debounce?: number
  minLength?: number
  keepQuery?: boolean
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'popup' | 'listbox' | 'option' | 'description' | 'empty' | 'retry' | 'spinner' | 'spacer'>
  popupWidth?: string
  virtual?: boolean
  strict?: boolean
  unstyled?: boolean
}>(), { debounce: 200, minLength: 1, keepQuery: true, strict: true, source: undefined, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

type Value = ValueOf<T, Row, ValueKey>
type Option = OptionOf<T, Row, ValueKey>

const model = defineModel<Value | null>({ default: null })

const query = defineModel<string>('query', { default: '' })

const emit = defineEmits<{
  search: [query: string]
  select: [option: Option]
}>()

defineSlots<{
  option?: (props: { option: Option, active: boolean }) => unknown
  empty?: (props: { query: string }) => unknown
  leading?: () => unknown
}>()

const ui = useDefaults('Combobox', props, { size: 'md' as ControlSize }, inheritFieldSize())
const part = usePart('combobox', props)
const themeAttrs = useScopeAttrs()
const t = useT()
const listId = useId()
const labelled = useField(props).labelledBy

const open = ref(false)
const active = ref(-1)
const keyed = ref(false)
const root = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const field = ref<InstanceType<typeof Input>>()
const anchor = computed(() => root.value)

const { style, placement: side } = useFloating(anchor, popup, open, () => ({ topLayer: !part.unstyled.value, placement: 'bottom-start', matchWidth: true, width: props.popupWidth }))
useDismiss(open, () => [root.value, popup.value], () => (open.value = false))

const found = shallowRef<SelectOption<T>[] | Row[]>([])
const fetching = ref(false)
const failed = ref(false)
let asking: AbortController | undefined
const given = computed(() => readOptions<T, Row>(props.source ? found.value : props.options, props.valueKey, props.labelKey))
const choices = computed(() => given.value.options)
const origin = (option: SelectOption<T>) => given.value.origin(option) as Option
const busy = computed(() => props.loading || fetching.value)
const short = computed(() => query.value.trim().length < props.minLength)
const visible = computed(() => (short.value ? [] : choices.value))
const told = computed(() => {
  if (!open.value) {
    return ''
  }
  if (short.value) {
    return t('type_more', { min: props.minLength })
  }
  if (failed.value) {
    return t('search_failed')
  }
  return busy.value || choices.value.length > 0 ? '' : t('no_results')
})
const chosenLabel = ref<string | null>(null)
const optionId = (index: number) => `${listId}-${index}`
const listbox = ref<HTMLElement>()
const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual) && open.value,
  count: () => visible.value.length,
  scroller: () => popup.value,
  list: () => listbox.value,
  keys: () => visible.value.map(option => option.value),
  estimate: 36,
})
const drawn = computed(() => visible.value.slice(virtualizer.range.value.start, virtualizer.range.value.end).map((option, at) => ({ option, index: virtualizer.range.value.start + at })))

let timer: ReturnType<typeof setTimeout> | undefined
let quiet = false

function stopAsking(): void {
  asking?.abort()
  asking = undefined
  fetching.value = false
}

async function ask(text: string): Promise<void> {
  stopAsking()
  const source = props.source
  if (!source) {
    return
  }
  const own = new AbortController()
  asking = own
  fetching.value = true
  failed.value = false
  try {
    const answer = await source(text, own.signal)
    if (asking === own) {
      found.value = answer
    }
  }
  catch {
    if (asking === own) {
      failed.value = true
    }
  }
  finally {
    if (asking === own) {
      asking = undefined
      fetching.value = false
    }
  }
}

function search(text: string): void {
  emit('search', text)
  void ask(text)
}

watch(query, (value) => {
  if (quiet) {
    quiet = false
    return
  }
  clearTimeout(timer)
  stopAsking()
  open.value = value.trim() !== ''
  active.value = -1
  if (props.strict && model.value !== null && value !== chosenLabel.value) {
    model.value = null
    chosenLabel.value = null
  }
  if (value.trim().length >= props.minLength) {
    timer = setTimeout(() => search(value.trim()), props.debounce)
  }
})

watch(model, (value) => {
  if (value !== null || chosenLabel.value === null) {
    return
  }
  quiet = query.value !== ''
  query.value = ''
  chosenLabel.value = null
})

watch(choices, () => {
  active.value = short.value ? -1 : choices.value.findIndex(o => !o.disabled)
  if (active.value >= 0) {
    virtualizer.scrollTo(active.value)
  }
})

watch(open, (shown) => {
  if (!shown) {
    clearTimeout(timer)
    stopAsking()
  }
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  stopAsking()
})

function choose(option: SelectOption<T>) {
  if (option.disabled) {
    return
  }
  clearTimeout(timer)
  model.value = option.value as Value
  chosenLabel.value = props.keepQuery ? option.label : ''
  emit('select', origin(option))
  open.value = false
  const next = props.keepQuery ? option.label : ''
  quiet = next !== query.value
  query.value = next
}

function move(step: number) {
  const list = visible.value
  if (list.every(o => o.disabled)) {
    return
  }
  let index = active.value < 0 && step < 0 ? list.length : active.value
  for (let i = 0; i < list.length; i++) {
    index = (index + step + list.length) % list.length
    if (!list[index]?.disabled) {
      break
    }
  }
  active.value = index
  virtualizer.scrollTo(index)
  void nextTick(() => popup.value?.querySelector(`#${CSS.escape(optionId(index))}`)?.scrollIntoView({ block: 'nearest' }))
}

function point(index: number, disabled?: boolean) {
  if (!disabled) {
    active.value = index
    keyed.value = false
  }
}

function onKey(event: KeyboardEvent) {
  if (composing(event)) {
    return
  }
  keyed.value = true
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp':
      event.preventDefault()
      if (!open.value && query.value.trim() !== '') {
        open.value = true
      }
      move(event.key === 'ArrowDown' ? 1 : -1)
      break
    case 'Enter': {
      const option = visible.value[active.value]
      if (open.value && option && !short.value) {
        event.preventDefault()
        choose(option)
      }
      break
    }
    case 'Escape':
      if (!open.value && query.value !== '') {
        event.preventDefault()
        query.value = ''
        model.value = null
      }
      break
    case 'Tab':
      open.value = false
      break
  }
}

defineExpose({ focus: () => field.value?.focus() })

const mounted = useMounted()
</script>

<template>
  <div ref="root" v-bind="part('root', { open, loading: busy })">
    <Input
      :id="id"
      ref="field"
      v-model="query"
      type="search"
      :size="ui.size"
      :invalid="invalid"
      :disabled="disabled"
      :required="required"
      :unstyled="unstyled"
      :placeholder="placeholder ?? t('search')"
      role="combobox"
      autocomplete="off"
      aria-autocomplete="list"
      :aria-expanded="open"
      :aria-controls="open ? listId : undefined"
      :aria-activedescendant="open && active >= 0 ? optionId(active) : undefined"
      :aria-busy="busy ? 'true' : undefined"
      @keydown="onKey"
      @focus="query.trim() !== '' && (open = true)"
    >
      <template v-if="$slots.leading" #leading><slot name="leading" /></template>
      <template v-if="busy" #trailing><Spinner v-bind="part('spinner')" size="sm" :unstyled="unstyled" /></template>
    </Input>
    <VisuallyHidden as="p" aria-live="polite" :unstyled="unstyled">{{ told }}</VisuallyHidden>

    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="select" :placement="side">
        <div v-if="open" ref="popup" v-bind="{ ...themeAttrs, ...part('popup') }" :class="part.styled('m-select-popup')" :style="style">
          <ul :id="listId" ref="listbox" v-bind="part('listbox')" role="listbox" :aria-labelledby="labelled" :aria-label="labelled ? undefined : placeholder" tabindex="-1">
            <li v-if="virtualizer.before.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.before.value}px` }" />
            <li
              v-for="{ option, index } in drawn"
              :id="optionId(index)"
              :key="`${typeof option.value}:${String(option.value)}`"
              v-bind="part('option', { active: index === active, keyed: keyed && index === active, selected: option.value === model, disabled: option.disabled })"
              v-ripple
              role="option"
              :aria-setsize="virtual ? visible.length : undefined"
              :aria-posinset="virtual ? index + 1 : undefined"
              :aria-selected="option.value === model"
              :aria-disabled="option.disabled ? 'true' : undefined"
              @pointermove="point(index, option.disabled)"
              @pointerdown.prevent
              @click="choose(option)"
            >
              <slot name="option" :option="origin(option)" :active="index === active">
                <span>
                  {{ option.label }}
                  <span v-if="option.description" v-bind="part('description')" :title="option.description">{{ option.description }}</span>
                </span>
              </slot>
            </li>
            <li v-if="virtualizer.after.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.after.value}px` }" />
            <li v-if="short" v-bind="part('empty')" role="presentation">{{ t('type_more', { min: minLength }) }}</li>
            <li v-else-if="failed" v-bind="part('empty')" role="presentation">
              {{ t('search_failed') }}
              <Button v-bind="part('retry')" size="sm" variant="ghost" :unstyled="unstyled" @click="search(query.trim())">{{ t('retry') }}</Button>
            </li>
            <li v-else-if="busy && choices.length === 0" v-bind="part('empty')" role="presentation">{{ t('loading') }}</li>
            <li v-else-if="options.length === 0" v-bind="part('empty')" role="presentation">
              <slot name="empty" :query="query">{{ t('no_results') }}</slot>
            </li>
          </ul>
          <ScrollBars v-if="!part.unstyled.value" />
        </div>
      </OverlayTransition>
    </Teleport>
  </div>
</template>
