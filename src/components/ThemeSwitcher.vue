<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '../config.ts'
import { useColorMode } from '../composables/theme.ts'
import type { ColorMode } from '../composables/theme.ts'
import { withViewTransition } from '../composables/view-transition.ts'
import * as ICON from '../icons/glyphs.ts'
import type { IconData } from '../icons/types.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Button from './Button.vue'
import Icon from './Icon.vue'
import Menu from './Menu.vue'
import SegmentedControl from './SegmentedControl.vue'

const props = withDefaults(defineProps<{
  variant?: 'button' | 'menu' | 'segmented'
  modes?: ColorMode[]
  size?: 'sm' | 'md'
  animated?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { variant: 'button', modes: () => ['light', 'dark', 'system'], size: 'md', animated: true })

const emit = defineEmits<{ change: [mode: ColorMode] }>()

const part = usePart('theme-switcher', props)
const t = useT()
const color = useColorMode()

const GLYPH: Record<ColorMode, IconData> = { light: ICON.sun, dark: ICON.moon, system: ICON.monitor }

const choose = (mode: ColorMode) => {
  if (mode === color.mode.value) {
    return
  }
  const apply = () => color.set(mode)
  if (props.animated) {
    withViewTransition(apply)
  }
  else {
    apply()
  }
  emit('change', mode)
}

const next = computed<ColorMode>(() => (color.resolved() === 'dark' ? 'light' : 'dark'))

const items = computed(() => props.modes.map(mode => ({
  label: t(mode),
  icon: GLYPH[mode],
  checked: color.mode.value === mode,
  onSelect: () => choose(mode),
})))

const options = computed(() => props.modes.map(mode => ({ value: mode, label: t(mode), icon: GLYPH[mode] })))
const segmented = computed({
  get: () => color.mode.value,
  set: (mode: ColorMode) => choose(mode),
})
</script>

<template>
  <span v-bind="part('root', { variant, mode: color.mode.value })">
    <Button
      v-if="variant === 'button'"
      square
      variant="ghost"
      tone="neutral"
      :size="size"
      :unstyled="unstyled"
      :aria-label="`${t('color_scheme')}: ${t(next)}`"
      :title="t(next)"
      @click="choose(next)"
    >
      <Icon :name="GLYPH[next]" />
    </Button>

    <Menu v-else-if="variant === 'menu'" :items="items" :label="t('color_scheme')" :unstyled="unstyled">
      <template #trigger="{ props: trigger }">
        <Button v-bind="trigger" square variant="ghost" tone="neutral" :size="size" :unstyled="unstyled" :aria-label="t('color_scheme')" :title="t('color_scheme')">
          <Icon :name="GLYPH[color.mode.value]" />
        </Button>
      </template>
    </Menu>

    <SegmentedControl v-else v-model="segmented" :options="options" :size="size" hide-label :label="t('color_scheme')" :unstyled="unstyled" />
  </span>
</template>
