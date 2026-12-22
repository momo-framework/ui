<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { vRipple } from '../directives/ripple.ts'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, resolveDynamicComponent, watch } from 'vue'
import { useShell } from '../composables/shell.ts'
import type { NavOrientation } from '../composables/shell.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { useT } from '../config.ts'
import * as ICON from '../icons/glyphs.ts'
import type { IconSource } from '../icons/types.ts'
import Glyph from './Glyph.vue'
import Icon from './Icon.vue'
import Popover from './Popover.vue'
import Tooltip from './Tooltip.vue'
import SystemGlyph from './SystemGlyph.vue'

export interface NavItem {
  id?: string
  label: string
  to?: string | Record<string, unknown>
  href?: string
  icon?: IconSource
  badge?: string | number
  exact?: boolean
  active?: boolean
  disabled?: boolean
  onSelect?: () => void
  children?: NavItem[]
}

export interface NavGroup {
  title?: string
  items: NavItem[]
}

const props = defineProps<{
  items: NavItem[]
  groups?: NavGroup[]
  title?: string
  orientation?: NavOrientation
  depth?: number
  pt?: PassThrough<'root' | 'title' | 'list' | 'item' | 'link' | 'icon' | 'label' | 'badge' | 'more' | 'chevron' | 'children'>
  unstyled?: boolean
}>()

defineSlots<{
  icon?: (props: { item: NavItem }) => unknown
}>()

const emit = defineEmits<{ select: [item: NavItem] }>()

const part = usePart('nav-list', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const shell = useShell()
const orientation = computed<NavOrientation>(() => props.orientation ?? shell?.orientation.value ?? 'vertical')
const rail = computed(() => (!props.orientation && orientation.value === 'vertical' && shell?.collapsed.value ? shell.rail.value : undefined))
const collapsed = computed(() => rail.value !== undefined)
const iconsOnly = computed(() => rail.value === 'icons')
const tipSide = computed(() => (shell?.navigation.value === 'end' ? 'left-start' : 'right-start'))

const routerLink = computed(() => {
  const found = resolveDynamicComponent('RouterLink')
  return typeof found === 'string' ? null : found
})

const t = useT()

const list = ref<HTMLElement>()
const fits = ref(Number.POSITIVE_INFINITY)

const BAR_LIMIT = 5
const fixed = () => (orientation.value === 'bar' && props.items.length > BAR_LIMIT ? BAR_LIMIT - 1 : Number.POSITIVE_INFINITY)
let widths: number[] = []
let observer: ResizeObserver | undefined

const count = () => {
  const box = list.value
  if (!box || widths.length === 0) {
    fits.value = fixed()
    return
  }
  const gap = Number.parseFloat(getComputedStyle(box).columnGap) || 0
  const total = widths.reduce((sum, width) => sum + width + gap, 0)
  if (total <= box.clientWidth) {
    fits.value = Number.POSITIVE_INFINITY
    return
  }
  const room = box.clientWidth - (box.querySelector<HTMLElement>('[data-part="more"]')?.offsetWidth ?? 48) - gap
  let used = 0
  let shown = 0
  for (const width of widths) {
    if (used + width + gap > room) {
      break
    }
    used += width + gap
    shown++
  }
  fits.value = shown
}

const measure = async () => {
  fits.value = Number.POSITIVE_INFINITY
  await nextTick()
  widths = [...(list.value?.querySelectorAll<HTMLElement>(':scope > [data-part="item"]') ?? [])].map(item => item.offsetWidth)
  count()
}

onMounted(() => {
  fits.value = fixed()
  if (typeof ResizeObserver === 'undefined') {
    return
  }
  const watcher = new ResizeObserver(count)
  observer = watcher
  watch([orientation, () => props.items.map(item => item.label).join()], async () => {
    watcher.disconnect()
    if (orientation.value === 'horizontal') {
      await measure()
      if (list.value) {
        watcher.observe(list.value)
      }
    }
    else {
      fits.value = fixed()
    }
  }, { immediate: true })
})
onBeforeUnmount(() => observer?.disconnect())

const overflow = computed(() => (Number.isFinite(fits.value) ? props.items.slice(fits.value) : []))
const router = getCurrentInstance()?.appContext.config.globalProperties.$router as { push: (to: unknown) => unknown, currentRoute: { value: { path: string } } } | undefined
const depth = computed(() => props.depth ?? 0)
const toggled = ref(new Map<string, boolean>())
const branchOpen = ref<string | null>(null)

function leads(item: NavItem, path: string): boolean {
  if (item.active) {
    return true
  }
  if (typeof item.to === 'string' && (path === item.to || path.startsWith(`${item.to}/`))) {
    return true
  }
  return (item.children ?? []).some(child => leads(child, path))
}

function holdsActive(item: NavItem): boolean {
  const path = router ? router.currentRoute.value.path : ''
  return leads({ label: item.label, children: item.children }, path)
}

const keys = computed(() => {
  const seen = new Set<string>()
  return props.items.map((item, index) => {
    const base = item.id ?? (typeof item.to === 'string' ? item.to : undefined) ?? item.href ?? `@${index}`
    const key = seen.has(base) ? `${base}@${index}` : base
    seen.add(key)
    return key
  })
})

function expanded(index: number): boolean {
  return toggled.value.get(keys.value[index] as string) ?? holdsActive(props.items[index] as NavItem)
}

function toggle(index: number) {
  const next = new Map(toggled.value)
  next.set(keys.value[index] as string, !expanded(index))
  toggled.value = next
}

function branchChosen(item: NavItem) {
  branchOpen.value = null
  emit('select', item)
}
const moreOpen = ref(false)
const sections = computed(() => {
  const hidden = new Set(overflow.value)
  const source = props.groups ?? [{ items: props.items }]
  return source.map(group => ({ title: group.title, items: group.items.filter(item => hidden.has(item)) })).filter(group => group.items.length)
})
const moreBadge = computed(() => {
  const badges = overflow.value.map(item => item.badge).filter(badge => badge !== undefined && badge !== 0 && badge !== '')
  if (!badges.length) {
    return undefined
  }
  return badges.every(badge => typeof badge === 'number') ? (badges as number[]).reduce((sum, badge) => sum + badge, 0) : ''
})
const morePlacement = computed(() => (orientation.value === 'bar' ? 'top' : 'bottom-end'))

function follow(item: NavItem, navigate?: (e?: MouseEvent) => unknown, event?: MouseEvent) {
  if (item.disabled) {
    event?.preventDefault()
    return
  }
  item.onSelect?.()
  if (navigate) {
    navigate(event)
  }
  else if (item.to && typeof item.to !== 'string' && router) {
    event?.preventDefault()
    void router.push(item.to)
  }
  emit('select', item)
  shell?.close()
}

function chosen(item: NavItem) {
  moreOpen.value = false
  emit('select', item)
}
</script>

<template>
  <div v-enter="depth ? 'fade-down' : false" v-bind="part('root', { collapsed, rail, orientation, depth: depth || undefined })">
    <p v-if="title && !collapsed && orientation === 'vertical'" v-bind="part('title')">{{ title }}</p>
    <ul ref="list" v-bind="part('list')" role="list">
      <li v-for="(item, index) in items" v-show="index < fits" :key="keys[index]" v-bind="part('item', { branch: Boolean(item.children?.length), expanded: Boolean(item.children?.length) && expanded(index) })">
        <Popover
          v-if="item.children?.length && (collapsed || orientation !== 'vertical')"
          :open="branchOpen === keys[index]"
          :placement="orientation === 'vertical' ? tipSide : morePlacement"
          :unstyled="unstyled"
          @update:open="value => (branchOpen = value ? keys[index] as string : null)"
        >
          <template #trigger="{ props: trigger }">
            <button
              v-ripple
              v-bind="{ ...trigger, ...part('link', { active: holdsActive(item), disabled: item.disabled, collapsed }) }"
              type="button"
              :aria-label="iconsOnly ? item.label : undefined"
            >
              <span v-if="item.icon || $slots.icon" v-bind="part('icon')" data-ripple-surface><slot name="icon" :item="item"><Glyph v-if="item.icon" :source="item.icon" /></slot></span>
              <span v-bind="part('label')">{{ item.label }}</span>
              <span v-if="!collapsed" v-bind="part('chevron')"><SystemGlyph name="expand" /></span>
            </button>
          </template>
          <nav :aria-label="item.label">
            <NavList :title="item.label" :items="item.children" orientation="vertical" :unstyled="unstyled" @select="branchChosen" />
          </nav>
        </Popover>
        <template v-else-if="item.children?.length">
          <button
            v-ripple
            v-bind="part('link', { active: holdsActive(item) && !expanded(index), disabled: item.disabled })"
            type="button"
            :aria-expanded="expanded(index) ? 'true' : 'false'"
            :aria-disabled="item.disabled ? 'true' : undefined"
            @click="!item.disabled && toggle(index)"
          >
            <span v-if="item.icon || $slots.icon" v-bind="part('icon')" data-ripple-surface><slot name="icon" :item="item"><Glyph v-if="item.icon" :source="item.icon" /></slot></span>
            <span v-bind="part('label')">{{ item.label }}</span>
            <span v-if="item.badge !== undefined && item.badge !== 0 && !expanded(index)" v-bind="part('badge')">{{ item.badge }}</span>
            <span v-bind="part('chevron', { expanded: expanded(index) })"><SystemGlyph name="expand" /></span>
          </button>
          <NavList
            v-if="expanded(index)"
            v-bind="part('children')"
            :items="item.children"
            orientation="vertical"
            :depth="depth + 1"
            :unstyled="unstyled"
            @select="child => emit('select', child)"
          />
        </template>
        <Tooltip
          v-else :text="item.label" :placement="tipSide" :disabled="!iconsOnly" :delay="150"
        >
          <template v-if="item.to && routerLink">
            <component :is="routerLink" v-slot="{ href, navigate, isActive, isExactActive }" :to="item.to" custom>
              <a
                v-ripple
                :href="href"
                v-bind="part('link', { active: item.active ?? (item.exact ? isExactActive : isActive), disabled: item.disabled, collapsed })"
                :aria-current="(item.active ?? (item.exact ? isExactActive : isActive)) ? 'page' : undefined"
                :aria-disabled="item.disabled ? 'true' : undefined"
                @click="follow(item, navigate, $event)"
              >
                <span v-if="item.icon || $slots.icon" v-bind="part('icon')" data-ripple-surface><slot name="icon" :item="item"><Glyph v-if="item.icon" :source="item.icon" /></slot></span>
                <span v-bind="part('label')">{{ item.label }}</span>
                <span v-if="item.badge !== undefined && item.badge !== 0" v-bind="part('badge')">{{ item.badge }}</span>
              </a>
            </component>
          </template>
          <component
            :is="item.href || item.to ? 'a' : 'button'"
            v-else
            v-ripple
            :href="item.href ?? (typeof item.to === 'string' ? item.to : undefined)"
            :type="item.href || item.to ? undefined : 'button'"
            v-bind="part('link', { active: item.active, disabled: item.disabled, collapsed })"
            :aria-current="item.active ? 'page' : undefined"
            :aria-disabled="item.disabled ? 'true' : undefined"
            @click="follow(item, undefined, $event)"
          >
            <span v-if="item.icon || $slots.icon" v-bind="part('icon')" data-ripple-surface><slot name="icon" :item="item"><Glyph v-if="item.icon" :source="item.icon" /></slot></span>
            <span v-bind="part('label')">{{ item.label }}</span>
            <span v-if="item.badge !== undefined && item.badge !== 0" v-bind="part('badge')">{{ item.badge }}</span>
          </component>
        </Tooltip>
      </li>
      <li v-if="overflow.length" v-bind="part('item')">
        <Popover v-model:open="moreOpen" :placement="morePlacement" :unstyled="unstyled" :pt="{ popup: { 'data-nav-overflow': orientation } }">
          <template #trigger="{ props: trigger }">
            <button v-ripple v-bind="{ ...trigger, ...part('more', { active: overflow.some(item => item.active) }) }" type="button" :aria-label="orientation === 'bar' ? undefined : t('overflow')">
              <span v-bind="part('icon')" data-ripple-surface><Icon :name="ICON.ellipsis" /></span>
              <span v-if="orientation === 'bar'" v-bind="part('label')">{{ t('overflow') }}</span>
              <span v-if="moreBadge !== undefined" v-bind="part('badge', { dot: moreBadge === '' })">{{ moreBadge }}</span>
            </button>
          </template>
          <nav :aria-label="t('overflow')">
            <NavList
              v-for="(section, index) in sections"
              :key="section.title ?? index"
              :title="section.title"
              :items="section.items"
              orientation="vertical"
              :unstyled="unstyled"
              @select="chosen"
            />
          </nav>
        </Popover>
      </li>
    </ul>
  </div>
</template>
