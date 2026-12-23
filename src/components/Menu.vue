<script lang="ts">
import type { InjectionKey } from 'vue'
import type { IconSource } from '../icons/types.ts'
import SystemGlyph from './SystemGlyph.vue'

export interface MenuItem {
  id?: string
  label: string
  onSelect?: () => void
  tone?: 'negative'
  disabled?: boolean
  shortcut?: string
  separated?: boolean
  icon?: IconSource
  checked?: boolean
  kind?: 'radio' | 'checkbox'
  group?: string
  href?: string
  target?: string
  items?: MenuItem[]
}

interface MenuHandle {
  show: (focus?: 'first' | 'last', move?: boolean) => Promise<void>
  close: (refocus?: boolean) => void
  isOpen: () => boolean
  items: () => MenuItem[]
}

interface ParentMenu {
  close: (refocus?: boolean) => void
  holds: (target: EventTarget[]) => boolean
  adopt: (child: MenuHandle) => () => void
}

const PARENT: InjectionKey<ParentMenu> = Symbol('menu')

const names = new WeakMap<MenuItem, string>()
let made = 0

const keyOf = (item: MenuItem): string => {
  if (item.id !== undefined) {
    return `id:${item.id}`
  }
  const known = names.get(item)
  if (known) {
    return known
  }
  const name = `item:${++made}`
  names.set(item, name)
  return name
}
</script>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, provide, ref, shallowReactive, useId, watch } from 'vue'
import { useMounted } from '../composables/mounted.ts'
import { vRipple } from '../directives/ripple.ts'
import { useDismiss } from '../composables/dismiss.ts'
import { useFloating } from '../composables/floating.ts'
import { inlineStep } from '../composables/direction.ts'
import type { Placement } from '../composables/floating.ts'
import { useScopeAttrs } from '../state/theme-scope.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Glyph from './Glyph.vue'
import OverlayTransition from './OverlayTransition.vue'
import ScrollBars from './ScrollBars.vue'

const props = withDefaults(defineProps<{
  items: MenuItem[]
  placement?: Placement
  label?: string
  pt?: PassThrough<'root' | 'trigger' | 'popup' | 'group' | 'heading' | 'item' | 'check' | 'icon' | 'label' | 'shortcut' | 'chevron' | 'separator'>
  unstyled?: boolean
}>(), { placement: 'bottom-end' })

const emit = defineEmits<{ select: [item: MenuItem] }>()

defineSlots<{
  trigger: (props: { open: boolean, props: Record<string, unknown> }) => unknown
  item?: (props: { item: MenuItem }) => unknown
}>()

const part = usePart('menu', props)
const themeAttrs = useScopeAttrs()
const id = useId()
const open = ref(false)
const root = ref<HTMLElement>()
const popup = ref<HTMLElement>()
const active = ref(-1)
const parent = inject(PARENT, null)
const children = shallowReactive(new Set<MenuHandle>())
const subOf = (item: MenuItem): MenuHandle | undefined => [...children].find(child => child.items() === item.items)
const { style, placement: drawnSide } = useFloating(root, popup, open, () => ({ topLayer: !part.unstyled.value, placement: parent ? 'right-start' : props.placement }))

provide(PARENT, {
  close: refocus => close(refocus),
  holds: path => path.some(el => el === popup.value || el === root.value),
  adopt: (child) => {
    children.add(child)
    return () => children.delete(child)
  },
})

if (parent) {
  onBeforeUnmount(parent.adopt({ show, close, isOpen: () => open.value, items: () => props.items }))
}

watch(() => props.items, (now, before) => {
  const was = before[active.value]
  const kept = was ? now.findIndex(item => item === was || keyOf(item) === keyOf(was) || (was.id === undefined && item.label === was.label)) : -1
  active.value = kept >= 0 || !open.value ? kept : enabled.value[0] ?? -1
  if (open.value) {
    void nextTick(focusActive)
  }
})

const choice = computed(() => props.items.some(item => item.checked !== undefined))
type Entry = { item: MenuItem, index: number }

const sections = computed(() => {
  const out: Entry[][] = []
  props.items.forEach((item, index) => {
    if (index === 0 || item.separated || item.group !== props.items[index - 1]?.group) {
      out.push([])
    }
    ;(out.at(-1) as Entry[]).push({ item, index })
  })
  return out
})
const enabled = computed(() => props.items.map((item, i) => (item.disabled ? -1 : i)).filter(i => i >= 0))

useDismiss(open, () => [root.value, popup.value], (reason, event) => {
  close(reason === 'escape')
  if (reason === 'outside' && parent && !parent.holds(event.composedPath())) {
    parent.close(false)
  }
})

async function show(focus: 'first' | 'last' = 'first', move = true) {
  open.value = true
  if (!move) {
    active.value = -1
    return
  }
  const chosen = props.items.findIndex(item => item.checked && !item.disabled)
  active.value = (chosen >= 0 ? chosen : focus === 'first' ? enabled.value[0] : enabled.value.at(-1)) ?? -1
  await nextTick()
  focusActive()
}

function close(refocus = true) {
  open.value = false
  if (refocus) {
    root.value?.querySelector<HTMLElement>('[aria-haspopup]')?.focus({ preventScroll: true })
  }
}

function focusActive() {
  popup.value?.querySelector<HTMLElement>(`[data-index="${active.value}"]`)?.focus()
}

const roleOf = (item: MenuItem) => (item.checked === undefined ? 'menuitem' : item.kind === 'checkbox' ? 'menuitemcheckbox' : 'menuitemradio')

function closeSubs(except?: MenuHandle) {
  children.forEach(child => child !== except && child.isOpen() && child.close(false))
}

function openSub(index: number, move = true) {
  const sub = subOf(props.items[index] as MenuItem)
  closeSubs(sub)
  if (!move && sub?.isOpen()) {
    return
  }
  active.value = index
  void sub?.show('first', move)
}

function select(item: MenuItem, event?: Event) {
  if (item.disabled) {
    event?.preventDefault()
    return
  }
  close()
  item.onSelect?.()
  emit('select', item)
}

function hover(index: number) {
  const item = props.items[index]
  if (item?.disabled) {
    return
  }
  if (item?.items?.length) {
    openSub(index, false)
    return
  }
  closeSubs()
  active.value = index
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
  const inline = inlineStep(event, popup.value)
  if (inline === 1 && props.items[active.value]?.items?.length) {
    event.preventDefault()
    openSub(active.value)
    return
  }
  if (inline === -1 && parent) {
    event.preventDefault()
    close()
    return
  }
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

const itemAttrs = (item: MenuItem, index: number) => ({
  ...part('item', { active: index === active.value, tone: item.tone, disabled: item.disabled, checked: item.checked }),
  'data-index': index,
  'tabindex': index === active.value ? 0 : -1,
  'aria-disabled': item.disabled ? true : undefined,
})

defineExpose({ show, close, open })
</script>

<template>
  <span ref="root" v-bind="part('root', { open })">
    <slot name="trigger" :open="open" :props="triggerProps" />
    <Teleport to="body" :disabled="!mounted">
      <OverlayTransition kind="menu" :placement="drawnSide">
        <div
          v-if="open"
          :id="id"
          ref="popup"
          v-bind="{ ...themeAttrs, ...part('popup') }"
          :class="part.styled('m-menu-popup')"
          role="menu"
          :aria-label="label"
          :data-submenu="parent ? '' : undefined"
          :style="style"
          @keydown="onMenuKey"
        >
          <template v-for="(section, at) in sections" :key="at">
            <div v-if="at > 0" v-bind="part('separator')" role="separator" />
            <div v-bind="part('group')" :role="sections.length > 1 || section[0]?.item.group ? 'group' : 'none'" :aria-labelledby="section[0]?.item.group ? `${id}-group-${at}` : undefined">
              <div v-if="section[0]?.item.group" :id="`${id}-group-${at}`" v-bind="part('heading')" role="presentation">{{ section[0].item.group }}</div>
              <template v-for="{ item, index } in section" :key="keyOf(item)">
                <Menu
                  v-if="item.items?.length"
                  role="none"
                  :items="item.items"
                  :label="item.label"
                  :pt="pt"
                  :unstyled="unstyled"
                  @select="emit('select', $event); close()"
                >
                  <template #trigger="{ open: expanded }">
                    <button
                      v-ripple
                      v-bind="itemAttrs(item, index)"
                      type="button"
                      role="menuitem"
                      aria-haspopup="menu"
                      :aria-expanded="expanded"
                      @click="!item.disabled && openSub(index)"
                      @pointerenter="hover(index)"
                    >
                      <slot name="item" :item="item">
                        <span v-if="choice" v-bind="part('check')" aria-hidden="true" />
                        <span v-if="item.icon" v-bind="part('icon')" aria-hidden="true"><Glyph :source="item.icon" /></span>
                        <span v-bind="part('label')">{{ item.label }}</span>
                        <span v-bind="part('chevron')" aria-hidden="true"><SystemGlyph name="next" /></span>
                      </slot>
                    </button>
                  </template>
                </Menu>
                <component
                  :is="item.href ? 'a' : 'button'"
                  v-else
                  v-ripple
                  v-bind="itemAttrs(item, index)"
                  :type="item.href ? undefined : 'button'"
                  :href="item.href && !item.disabled ? item.href : undefined"
                  :target="item.href ? item.target : undefined"
                  :rel="item.href && item.target === '_blank' ? 'noopener noreferrer' : undefined"
                  :role="roleOf(item)"
                  :aria-checked="item.checked === undefined ? undefined : item.checked"
                  @click="select(item, $event)"
                  @pointerenter="hover(index)"
                >
                  <slot name="item" :item="item">
                    <span v-if="choice" v-bind="part('check')" aria-hidden="true"><SystemGlyph v-if="item.checked" name="check" /></span>
                    <span v-if="item.icon" v-bind="part('icon')" aria-hidden="true"><Glyph :source="item.icon" /></span>
                    <span v-bind="part('label')">{{ item.label }}</span>
                    <kbd v-if="item.shortcut" v-bind="part('shortcut')">{{ item.shortcut }}</kbd>
                  </slot>
                </component>
              </template>
            </div>
          </template>
          <ScrollBars v-if="!part.unstyled.value" />
        </div>
      </OverlayTransition>
    </Teleport>
  </span>
</template>
