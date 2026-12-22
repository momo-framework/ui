<script setup lang="ts">
import { provideDefaults } from '../state/defaults.ts'
import type { ComponentDefaults } from '../state/defaults.ts'

const props = defineProps<{ values: ComponentDefaults }>()

defineSlots<{ default?: () => unknown }>()

provideDefaults(() => props.values)
</script>

<template>
  <slot />
</template>
