<script setup lang="ts">
import { providePanelRoom } from '../state/panel-room.ts'

defineSlots<{ default?: () => unknown }>()

providePanelRoom(() => 'aside')
</script>

<template>
  <slot />
</template>
