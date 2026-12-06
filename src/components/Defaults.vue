<script setup lang="ts">
import { provideDefaults } from '../composables/defaults.ts'
import type { ComponentDefaults } from '../composables/defaults.ts'

const props = defineProps<{ values: ComponentDefaults }>()

defineSlots<{ default?: () => unknown }>()

provideDefaults(() => props.values)
</script>

<template>
  <slot />
</template>
