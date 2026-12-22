<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useT } from '../config.ts'
import { useFocusTrap } from '../composables/focus.ts'
import { useScrollLock } from '../composables/scroll-lock.ts'
import { provideShell } from '../composables/shell.ts'
import type { NavOrientation, ShellLayout, ShellNavigation, ShellRail, ShellReveal } from '../composables/shell.ts'
import { withViewTransition } from '../composables/view-transition.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import NavList from './NavList.vue'
import OverlayTransition from './OverlayTransition.vue'
import type { NavGroup, NavItem } from './NavList.vue'

const props = withDefaults(defineProps<{
  navigation?: ShellNavigation
  reveal?: ShellReveal
  rail?: ShellRail
  header?: 'inset' | 'full'
  mobile?: 'drawer' | 'bottom'
  items?: (NavItem | NavGroup)[]
  breakpoint?: number
  collapsible?: boolean
  persist?: string | false
  pt?: PassThrough<'root' | 'sidebar' | 'brand' | 'nav' | 'footer' | 'collapse' | 'header' | 'toggle' | 'content' | 'bar' | 'actions' | 'main' | 'aside' | 'edge' | 'handle' | 'backdrop'>
  unstyled?: boolean
}>(), { navigation: 'start', reveal: 'always', rail: 'labels', header: 'inset', mobile: 'drawer', breakpoint: 1024, collapsible: true, persist: false, items: undefined })

const emit = defineEmits<{
  'update:navigation': [navigation: ShellNavigation]
  'update:reveal': [reveal: ShellReveal]
}>()

const collapsed = defineModel<boolean>('collapsed', { default: false })
const open = defineModel<boolean>('open', { default: false })

const slots = defineSlots<{
  brand?: (props: { collapsed: boolean }) => unknown
  nav?: (props: { collapsed: boolean, orientation: NavOrientation }) => unknown
  sidebar?: (props: { collapsed: boolean, orientation: NavOrientation }) => unknown
  footer?: (props: { collapsed: boolean }) => unknown
  header?: () => unknown
  actions?: () => unknown
  aside?: () => unknown
  default?: () => unknown
}>()

const part = usePart('app-shell', props)
const sidebarId = `${useId()}-sidebar`
const vEnter = useEnterMotion(() => part.unstyled.value)
const t = useT()

const chosenNavigation = ref<ShellNavigation | null>(null)
const chosenReveal = ref<ShellReveal | null>(null)
watch(() => props.navigation, () => (chosenNavigation.value = null))
watch(() => props.reveal, () => (chosenReveal.value = null))
const navigation = computed(() => chosenNavigation.value ?? props.navigation)
const reveal = computed(() => chosenReveal.value ?? props.reveal)

const compact = ref(false)
let unwatchScreen: (() => void) | undefined

const NAVIGATIONS: ShellNavigation[] = ['start', 'end', 'top', 'bottom']
const REVEALS: ShellReveal[] = ['always', 'hover', 'scroll']

function restore() {
  if (!props.persist) {
    return
  }
  try {
    const saved = JSON.parse(localStorage.getItem(props.persist) ?? 'null') as Partial<ShellLayout> | null
    const savedNavigation = NAVIGATIONS.find(item => item === saved?.navigation)
    const savedReveal = REVEALS.find(item => item === saved?.reveal)
    if (savedNavigation) {
      chosenNavigation.value = savedNavigation
    }
    if (savedReveal) {
      chosenReveal.value = savedReveal
    }
    if (typeof saved?.collapsed === 'boolean') {
      collapsed.value = saved.collapsed
    }
  }
  catch {
    return
  }
}

const layout = computed<ShellLayout>(() => ({ navigation: navigation.value, reveal: reveal.value, collapsed: collapsed.value }))

watch(layout, (value) => {
  if (!props.persist) {
    return
  }
  try {
    localStorage.setItem(props.persist, JSON.stringify(value))
  }
  catch {
    return
  }
})

onMounted(() => {
  restore()
  const query = window.matchMedia(`(max-width: ${props.breakpoint - 0.02}px)`)
  const sync = () => {
    compact.value = query.matches
    if (!compact.value) {
      open.value = false
    }
  }
  sync()
  query.addEventListener('change', sync)
  unwatchScreen = () => query.removeEventListener('change', sync)
})
onBeforeUnmount(() => unwatchScreen?.())

const place = computed<ShellNavigation>(() => {
  const side = navigation.value === 'start' || navigation.value === 'end'
  return compact.value && side && props.mobile === 'bottom' ? 'bottom' : navigation.value
})
const side = computed(() => place.value === 'start' || place.value === 'end')
const drawer = computed(() => compact.value && place.value !== 'bottom')
const hovering = computed(() => reveal.value === 'hover' && !compact.value)
const floating = computed(() => drawer.value || (hovering.value && side.value))
const docked = computed(() => side.value && !floating.value)
const narrow = computed(() => collapsed.value && docked.value)
const orientation = computed<NavOrientation>(() => (place.value === 'bottom' ? 'bar' : place.value === 'top' && !drawer.value ? 'horizontal' : 'vertical'))

const hidden = ref(props.reveal === 'hover')
watch(reveal, (value) => {
  hidden.value = value === 'hover'
})
const concealed = computed(() => hidden.value && !open.value && (reveal.value === 'scroll' || hovering.value))

let leaveTimer: ReturnType<typeof setTimeout> | undefined
const show = () => {
  clearTimeout(leaveTimer)
  if (drawer.value) {
    open.value = true
  }
  else {
    hidden.value = false
  }
}
const hide = () => {
  clearTimeout(leaveTimer)
  if (drawer.value) {
    open.value = false
  }
  else if (reveal.value !== 'always') {
    hidden.value = true
  }
}
const leave = () => {
  if (hovering.value) {
    clearTimeout(leaveTimer)
    leaveTimer = setTimeout(hide, 280)
  }
}
const enter = () => clearTimeout(leaveTimer)
const peek = () => {
  show()
  leaveTimer = setTimeout(hide, 1200)
}

let lastY = 0
let frame = 0
const onScroll = () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const y = window.scrollY
    if (Math.abs(y - lastY) < 6) {
      return
    }
    hidden.value = y > lastY && y > 64
    lastY = y
  })
}
watch(() => reveal.value === 'scroll', (on) => {
  if (typeof window === 'undefined') {
    return
  }
  window.removeEventListener('scroll', onScroll)
  if (on) {
    hidden.value = false
    lastY = window.scrollY
    window.addEventListener('scroll', onScroll, { passive: true })
  }
}, { immediate: true, flush: 'post' })
onBeforeUnmount(() => {
  clearTimeout(leaveTimer)
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', onScroll)
})

const sidebar = ref<HTMLElement>()
const modal = computed(() => drawer.value && open.value)
useFocusTrap(sidebar, modal)
useScrollLock(modal)

const onKey = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') {
    return
  }
  if (open.value) {
    event.stopPropagation()
    open.value = false
  }
  else if (hovering.value && !concealed.value) {
    hide()
  }
}

const groups = computed<NavGroup[]>(() => {
  const list = props.items ?? []
  return list.some(entry => 'items' in entry) ? list.map(entry => ('items' in entry ? entry : { items: [entry] })) : list.length ? [{ items: list as NavItem[] }] : []
})
const flat = computed(() => groups.value.flatMap(group => group.items))
const hasNav = computed(() => Boolean(slots.nav || slots.sidebar || groups.value.length))

function close() {
  open.value = false
  if (hovering.value) {
    hide()
  }
}

function set(change: Partial<ShellLayout>) {
  const apply = async () => {
    if (change.navigation && change.navigation !== navigation.value) {
      chosenNavigation.value = change.navigation
      emit('update:navigation', change.navigation)
    }
    if (change.reveal && change.reveal !== reveal.value) {
      chosenReveal.value = change.reveal
      emit('update:reveal', change.reveal)
    }
    if (change.collapsed !== undefined) {
      collapsed.value = change.collapsed
    }
    await nextTick()
  }
  if (change.navigation && change.navigation !== navigation.value) {
    withViewTransition(apply, 'morph')
  }
  else {
    void apply()
  }
}

provideShell({
  collapsed: narrow,
  rail: computed(() => props.rail),
  compact,
  close,
  navigation: place,
  layout,
  orientation,
  open: show,
  hide,
  set,
})

const state = computed(() => ({
  navigation: place.value,
  reveal: reveal.value,
  rail: props.rail,
  header: props.header,
  collapsed: narrow.value,
  compact: compact.value,
  floating: floating.value,
  docked: docked.value,
  open: open.value,
  hidden: concealed.value,
  aside: Boolean(slots.aside),
}))
const navLabel = computed(() => t('navigation'))
</script>

<template>
  <div v-bind="part('root', state)" @keydown="onKey">
    <div v-if="drawer && open" v-enter v-bind="part('backdrop')" @click="open = false" />

    <div v-if="hovering && hasNav && concealed && !drawer" v-bind="part('edge', { navigation: place })" aria-hidden="true" @pointerenter="peek">
      <span v-enter="'pop'" v-bind="part('handle')" />
    </div>

    <aside
      v-if="hasNav && (side || drawer)"
      :id="sidebarId"
      ref="sidebar"
      v-bind="part('sidebar', { collapsed: narrow, rail: narrow ? rail : undefined, open, floating, hidden: side && concealed })"
      :aria-label="navLabel"
      :inert="(drawer && !open) || (side && concealed) ? true : undefined"
      @pointerenter="enter"
      @pointerleave="leave"
      @focusin="hovering && show()"
    >
      <div v-if="$slots.brand && header === 'inset'" v-bind="part('brand')">
        <slot name="brand" :collapsed="narrow" />
      </div>
      <nav v-enter="{ preset: 'fade', replay: collapsed }" v-bind="part('nav')" :aria-label="navLabel">
        <slot name="nav" :collapsed="narrow" orientation="vertical">
          <slot name="sidebar" :collapsed="narrow" orientation="vertical">
            <NavList v-for="(group, index) in groups" :key="group.title ?? index" :title="group.title" :items="group.items" :unstyled="unstyled" />
          </slot>
        </slot>
      </nav>
      <div v-if="$slots.footer || (collapsible && docked)" v-bind="part('footer')">
        <slot name="footer" :collapsed="narrow" />
        <button
          v-if="collapsible && docked"
          v-bind="part('collapse')"
          type="button"
          :aria-label="narrow ? t('expand') : t('collapse')"
          :title="narrow ? t('expand') : t('collapse')"
          :aria-expanded="!narrow"
          :aria-controls="sidebarId"
          @click="collapsed = !collapsed"
        >
          <Icon :name="ICON.chevronsLeft" />
        </button>
      </div>
    </aside>

    <header v-bind="part('header', { hidden: place === 'top' && concealed })" @pointerenter="place === 'top' && enter()" @pointerleave="place === 'top' && leave()">
      <button
        v-if="drawer && hasNav"
        v-bind="part('toggle')"
        type="button"
        :aria-label="t('open_menu')"
        :aria-expanded="open"
        :aria-controls="sidebarId"
        @click="open = !open"
      >
        <Icon :name="ICON.menu" />
      </button>
      <div v-if="$slots.brand && (header === 'full' || !docked)" v-bind="part('brand')">
        <slot name="brand" :collapsed="false" />
      </div>
      <nav v-if="hasNav && place === 'top' && !drawer" v-bind="part('nav')" :aria-label="navLabel">
        <slot name="nav" :collapsed="false" orientation="horizontal">
          <slot name="sidebar" :collapsed="false" orientation="horizontal">
            <NavList :items="flat" :groups="groups" :unstyled="unstyled" />
          </slot>
        </slot>
      </nav>
      <div v-if="$slots.header" v-bind="part('content')">
        <slot name="header" />
      </div>
      <div v-if="$slots.actions" v-bind="part('actions')">
        <slot name="actions" />
      </div>
    </header>

    <main v-bind="part('main')">
      <slot />
    </main>

    <OverlayTransition kind="aside">
      <aside v-if="$slots.aside" v-bind="part('aside')">
        <slot name="aside" />
      </aside>
    </OverlayTransition>

    <nav
      v-if="hasNav && place === 'bottom'"
      v-bind="part('bar', { hidden: concealed })"
      :aria-label="navLabel"
      @pointerenter="enter"
      @pointerleave="leave"
      @focusin="reveal === 'hover' && show()"
    >
      <slot name="nav" :collapsed="false" orientation="bar">
        <slot name="sidebar" :collapsed="false" orientation="bar">
          <NavList :items="flat" :groups="groups" :unstyled="unstyled" />
        </slot>
      </slot>
    </nav>
  </div>
</template>
