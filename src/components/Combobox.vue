<script setup lang="ts" generic="T extends string | number">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { vRipple } from '../directives/ripple.ts'
import { useT } from '../config.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useFloating } from '../composables/floating.ts'
import { useDefaults } from '../composables/defaults.ts'
import { inheritFieldSize, useField } from '../composables/field.ts'
import { composing } from '../composables/keys.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { useVirtual } from '../composables/virtual.ts'
import type { ControlSize } from '../scale.ts'
import Input from './Input.vue'
import type { SelectOption } from './Select.vue'
import ScrollBars from './ScrollBars.vue'
import Spinner from './Spinner.vue'
import OverlayTransition from './OverlayTransition.vue'

const props = withDefaults(defineProps<{
  options: SelectOption<T>[]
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
  pt?: PassThrough<'root' | 'popup' | 'listbox' | 'option' | 'description' | 'empty' | 'spinner' | 'spacer'>
  popupWidth?: string
  virtual?: boolean
  unstyled?: boolean
}>(), { debounce: 200, minLength: 1, keepQuery: true, size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<T | null>({ default: null })

const query = defineModel<string>('query', { default: '' })

const emit = defineEmits<{
  search: [query: string]
  select: [option: SelectOption<T>]
}>()

defineSlots<{
  option?: (props: { option: SelectOption<T>, active: boolean }) => unknown
  empty?: (props: { query: string }) => unknown
  leading?: () => unknown
}>()

const ui = useDefaults('Combobox', props, { size: 'md' as ControlSize }, inheritFieldSize())
const part = usePart('combobox', props)
const t = useT()
const listId = useId()
const labelled = useField(props).labelledBy

const open = ref(false)
const active = ref(-1)
const root = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const field = ref<InstanceType<typeof Input>>()
const anchor = computed(() => root.value)

const { style, placement: side } = useFloating(anchor, popup, open, () => ({ topLayer: !part.unstyled.value, placement: 'bottom-start', matchWidth: true, width: props.popupWidth }))
useDismiss(open, () => [root.value, popup.value], () => (open.value = false))

const short = computed(() => query.value.trim().length < props.minLength)
const visible = computed(() => (short.value ? [] : props.options))
const optionId = (index: number) => `${listId}-${index}`
const listbox = ref<HTMLElement>()
const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual) && open.value,
  count: () => visible.value.length,
  scroller: () => popup.value,
  list: () => listbox.value,
  estimate: 36,
})
const drawn = computed(() => visible.value.slice(virtualizer.range.value.start, virtualizer.range.value.end).map((option, at) => ({ option, index: virtualizer.range.value.start + at })))

let timer: ReturnType<typeof setTimeout> | undefined
let quiet = false

watch(query, (value) => {
  if (quiet) {
    quiet = false
    return
  }
  clearTimeout(timer)
  open.value = value.trim() !== ''
  active.value = -1
  if (value.trim().length >= props.minLength) {
    timer = setTimeout(() => emit('search', value.trim()), props.debounce)
  }
})

watch(() => props.options, () => {
  active.value = props.options.findIndex(o => !o.disabled)
})

watch(open, (shown) => {
  if (!shown) {
    clearTimeout(timer)
  }
})

onBeforeUnmount(() => clearTimeout(timer))

function choose(option: SelectOption<T>) {
  if (option.disabled) {
    return
  }
  clearTimeout(timer)
  model.value = option.value
  emit('select', option)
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

function onKey(event: KeyboardEvent) {
  if (composing(event)) {
    return
  }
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
      if (open.value && option) {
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
  <div ref="root" v-bind="part('root', { open, loading })">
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
      :aria-busy="loading ? 'true' : undefined"
      @keydown="onKey"
      @focus="query.trim() !== '' && (open = true)"
    >
      <template v-if="$slots.leading" #leading><slot name="leading" /></template>
      <template v-if="loading" #trailing><Spinner v-bind="part('spinner')" size="sm" :unstyled="unstyled" /></template>
    </Input>

    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="select" :placement="side">
        <div v-if="open" ref="popup" v-bind="part('popup')" :class="part.styled('m-select-popup')" :style="style">
          <ul :id="listId" ref="listbox" v-bind="part('listbox')" role="listbox" :aria-labelledby="labelled" :aria-label="labelled ? undefined : placeholder" tabindex="-1">
            <li v-if="virtualizer.before.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.before.value}px` }" />
            <li
              v-for="{ option, index } in drawn"
              :id="optionId(index)"
              :key="String(option.value)"
              v-bind="part('option', { active: index === active, selected: option.value === model, disabled: option.disabled })"
              v-ripple
              role="option"
              :aria-setsize="virtual ? visible.length : undefined"
              :aria-posinset="virtual ? index + 1 : undefined"
              :aria-selected="option.value === model"
              :aria-disabled="option.disabled ? 'true' : undefined"
              @pointerenter="!option.disabled && (active = index)"
              @pointerdown.prevent
              @click="choose(option)"
            >
              <slot name="option" :option="option" :active="index === active">
                <span>
                  {{ option.label }}
                  <span v-if="option.description" v-bind="part('description')" :title="option.description">{{ option.description }}</span>
                </span>
              </slot>
            </li>
            <li v-if="virtualizer.after.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.after.value}px` }" />
            <li v-if="short" v-bind="part('empty')" role="presentation">{{ t('type_more', { min: minLength }) }}</li>
            <li v-else-if="loading && options.length === 0" v-bind="part('empty')" role="presentation">{{ t('loading') }}</li>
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
