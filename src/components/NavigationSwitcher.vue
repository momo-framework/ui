<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '../config.ts'
import { useShell } from '../composables/shell.ts'
import type { ShellContext, ShellNavigation, ShellReveal } from '../composables/shell.ts'
import type { MessageKey } from '../i18n.ts'
import * as ICON from '../icons/glyphs.ts'
import type { IconData } from '../icons/types.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Button from './Button.vue'
import Icon from './Icon.vue'
import Menu from './Menu.vue'
import type { MenuItem } from './Menu.vue'

const props = withDefaults(defineProps<{
  navigations?: ShellNavigation[]
  reveals?: ShellReveal[] | false
  size?: 'sm' | 'md'
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { navigations: () => ['start', 'end', 'top', 'bottom'], reveals: () => ['always', 'hover', 'scroll'], size: 'md' })

const emit = defineEmits<{ change: [layout: { navigation: ShellNavigation, reveal: ShellReveal }] }>()

const part = usePart('navigation-switcher', props)
const t = useT()
const shell = useShell()

const GLYPH: Record<ShellNavigation, IconData> = { start: ICON.panelLeft, end: ICON.panelRight, top: ICON.panelTop, bottom: ICON.panelBottom }

function menuOf(context: ShellContext) {
  const choose = (change: { navigation?: ShellNavigation, reveal?: ShellReveal }) => {
    context.set(change)
    const layout = context.layout.value
    emit('change', { navigation: change.navigation ?? layout.navigation, reveal: change.reveal ?? layout.reveal })
  }

  const items = computed<MenuItem[]>(() => {
    const layout = context.layout.value
    const places = props.navigations.map(navigation => ({
      label: t(`nav_${navigation}` as MessageKey),
      icon: GLYPH[navigation],
      checked: layout.navigation === navigation,
      onSelect: () => choose({ navigation }),
    }))
    const reveals = (props.reveals || []).map((reveal, index) => ({
      label: t(`reveal_${reveal}` as MessageKey),
      checked: layout.reveal === reveal,
      separated: index === 0,
      onSelect: () => choose({ reveal }),
    }))
    return [...places, ...reveals]
  })

  return { items, navigation: computed(() => context.layout.value.navigation) }
}

const menu = shell && menuOf(shell)
</script>

<template>
  <span v-if="menu" v-bind="part('root', { navigation: menu.navigation.value })">
    <Menu :items="menu.items.value" :label="t('layout')" :unstyled="unstyled">
      <template #trigger="{ props: trigger }">
        <Button
          v-bind="trigger"
          square
          variant="ghost"
          tone="neutral"
          :size="size"
          :unstyled="unstyled"
          :aria-label="t('layout')"
          :title="t('layout')"
        >
          <Icon :name="GLYPH[menu.navigation.value]" />
        </Button>
      </template>
    </Menu>
  </span>
</template>
