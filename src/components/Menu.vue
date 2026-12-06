<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { vRipple } from '../directives/ripple.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useFloating } from '../composables/floating.ts'
import type { Placement } from '../composables/floating.ts'
import type { IconSource } from '../icons/types.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { ICON } from '../icons/lucide.ts'
import Glyph from './Glyph.vue'
import Icon from './Icon.vue'
import OverlayTransition from './OverlayTransition.vue'

export interface MenuItem {
  label: string
  onSelect?: () => void
  tone?: 'negative'
  disabled?: boolean
  shortcut?: string
  separated?: boolean
  icon?: IconSource
  checked?: boolean
}

const props = withDefaults(defineProps<{
  items: MenuItem[]
  placement?: Placement
  label?: string
  pt?: PassThrough<'root' | 'trigger' | 'popup' | 'group' | 'item' | 'check' | 'icon' | 'label' | 'shortcut' | 'separator'>
  unstyled?: boolean
}>(), { placement: 'bottom-end' })

defineSlots<{
  trigger: (props: { open: boolean, props: Record<string, unknown> }) => unknown
  item?: (props: { item: MenuItem }) => unknown
}>()

const part = usePart('menu', props)
const id = useId()
const open = ref(false)
const root = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const active = ref(-1)
const { style, placement: side } = useFloating(root, popup, open, () => ({ placement: props.placement }))

const choice = computed(() => props.items.some(item => item.checked !== undefined))
type Entry = { item: MenuItem, index: number }

const sections = computed(() => {
  const out: Entry[][] = []
  props.items.forEach((item, index) => {
    if (index === 0 || item.separated) {
      out.push([])
    }
    ;(out.at(-1) as Entry[]).push({ item, index })
  })
  return out
})
const enabled = computed(() => props.items.map((item, i) => (item.disabled ? -1 : i)).filter(i => i >= 0))

useDismiss(open, () => [root.value, popup.value], reason => close(reason === 'escape'))

async function show(focus: 'first' | 'last' = 'first') {
  open.value = true
  const chosen = props.items.findIndex(item => item.checked && !item.disabled)
  active.value = (chosen >= 0 ? chosen : focus === 'first' ? enabled.value[0] : enabled.value.at(-1)) ?? -1
  await nextTick()
  focusActive()
}

function close(refocus = true) {
  open.value = false
  if (refocus) {
    root.value?.querySelector<HTMLElement>('[aria-haspopup]')?.focus()
  }
}

function focusActive() {
  popup.value?.querySelector<HTMLElement>(`[data-index="${active.value}"]`)?.focus()
}

function select(item: MenuItem) {
  if (item.disabled) {
    return
  }
  close()
  item.onSelect?.()
}

function step(by: number) {
  const list = enabled.value
  const at = list.indexOf(active.value)
  active.value = list[(at + by + list.length) % list.length] ?? -1
  focusActive()
}

function jump(index: number | undefined) {
  active.value = index ?? -1
  focusActive()
}

function onMenuKey(event: KeyboardEvent) {
  const keys: Record<string, () => void> = {
    ArrowDown: () => step(1),
    ArrowUp: () => step(-1),
    Home: () => jump(enabled.value[0]),
    End: () => jump(enabled.value.at(-1)),
    Tab: () => close(false),
  }
  const action = keys[event.key]
  if (action) {
    if (event.key !== 'Tab') {
      event.preventDefault()
    }
    action()
  }
  else if (event.key.length === 1 && event.key !== ' ' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const from = enabled.value.indexOf(active.value)
    const order = [...enabled.value.slice(from + 1), ...enabled.value.slice(0, from + 1)]
    const match = order.find(i => props.items[i]?.label.toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()))
    if (match !== undefined) {
      active.value = match
      focusActive()
    }
  }
}

const triggerProps = computed(() => ({
  'aria-haspopup': 'menu',
  'aria-expanded': open.value,
  'aria-controls': open.value ? id : undefined,
  'onClick': () => (open.value ? close() : show()),
  'onKeydown': (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      void show(event.key === 'ArrowDown' ? 'first' : 'last')
    }
  },
}))

const mounted = useMounted()
</script>

<template>
  <span ref="root" v-bind="part('root', { open })">
    <slot name="trigger" :open="open" :props="triggerProps" />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="menu" :placement="side">
        <div
          v-if="open"
          :id="id"
          ref="popup"
          v-bind="part('popup')"
          :class="part.styled('m-menu-popup')"
          role="menu"
          :aria-label="label"
          :style="style"
          @keydown="onMenuKey"
        >
          <template v-for="(section, at) in sections" :key="at">
            <div v-if="at > 0" v-bind="part('separator')" role="separator" />
            <div v-bind="part('group')" :role="sections.length > 1 ? 'group' : 'none'">
              <button
                v-for="{ item, index } in section"
                :key="index"
                v-ripple
                v-bind="part('item', { active: index === active, tone: item.tone, disabled: item.disabled, checked: item.checked })"
                type="button"
                :role="item.checked === undefined ? 'menuitem' : 'menuitemradio'"
                :aria-checked="item.checked === undefined ? undefined : item.checked"
                :data-index="index"
                :tabindex="index === active ? 0 : -1"
                :aria-disabled="item.disabled ? 'true' : undefined"
                @click="select(item)"
                @pointerenter="!item.disabled && (active = index)"
              >
                <slot name="item" :item="item">
                  <span v-if="choice" v-bind="part('check')" aria-hidden="true"><Icon v-if="item.checked" :name="ICON.check" /></span>
                  <span v-if="item.icon" v-bind="part('icon')" aria-hidden="true"><Glyph :source="item.icon" /></span>
                  <span v-bind="part('label')">{{ item.label }}</span>
                  <kbd v-if="item.shortcut" v-bind="part('shortcut')">{{ item.shortcut }}</kbd>
                </slot>
              </button>
            </div>
          </template>
        </div>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
