<script setup lang="ts">
import { useT } from '../state/kit.ts'
import { useFullscreen } from '../composables/fullscreen.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Button from './Button.vue'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

const props = withDefaults(defineProps<{
  target?: HTMLElement | null
  size?: 'sm' | 'md'
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { size: 'md', target: undefined })

const part = usePart('fullscreen-button', props)
const t = useT()
const screen = useFullscreen(() => props.target)
</script>

<template>
  <Button
    v-if="screen.supported.value"
    v-bind="part('root', { active: screen.active.value })"
    square
    variant="ghost"
    tone="neutral"
    :size="size"
    :unstyled="unstyled"
    :aria-label="screen.active.value ? t('exit_fullscreen') : t('fullscreen')"
    :aria-pressed="screen.active.value"
    :title="screen.active.value ? t('exit_fullscreen') : t('fullscreen')"
    @click="screen.toggle()"
  >
    <Icon :name="screen.active.value ? ICON.minimize : ICON.maximize" />
  </Button>
</template>
