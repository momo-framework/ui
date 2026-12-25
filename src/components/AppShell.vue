<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, ref, useId } from 'vue'
import { useT } from '../state/kit.ts'
import { useFocusTrap } from '../composables/focus.ts'
import { useScrollLock } from '../composables/scroll-lock.ts'
import { provideShell } from '../state/shell.ts'
import type { NavOrientation, ShellNavigation, ShellRail, ShellReveal } from '../state/shell.ts'
import { useCompact, useShellLayout } from '../state/shell-layout.ts'
import { useShellReveal } from '../state/shell-reveal.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import AsideRoom from './AsideRoom.vue'
import Icon from './Icon.vue'
import NavList from './NavList.vue'
import OverlayTransition from './OverlayTransition.vue'
import ScrollBars from './ScrollBars.vue'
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

const { navigation, reveal, layout, set } = useShellLayout(props, collapsed, {
  navigation: value => emit('update:navigation', value),
  reveal: value => emit('update:reveal', value),
})
const compact = useCompact(() => props.breakpoint, () => (open.value = false))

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

const { concealed, show, hide, enter, leave, peek, close, onKey } = useShellReveal({ reveal, open, drawer, hovering })

const sidebar = ref<HTMLElement>()
const modal = computed(() => drawer.value && open.value)
useFocusTrap(sidebar, modal)
useScrollLock(modal)

const groups = computed<NavGroup[]>(() => {
  const list = props.items ?? []
  return list.some(entry => 'items' in entry) ? list.map(entry => ('items' in entry ? entry : { items: [entry] })) : list.length ? [{ items: list as NavItem[] }] : []
})
const flat = computed(() => groups.value.flatMap(group => group.items))
const hasNav = computed(() => Boolean(slots.nav || slots.sidebar || groups.value.length))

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
        <ScrollBars v-if="!part.unstyled.value" />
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
        <AsideRoom><slot name="aside" /></AsideRoom>
        <ScrollBars v-if="!part.unstyled.value" />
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
