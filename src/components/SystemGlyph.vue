<script setup lang="ts">
import { useSystemIcons } from '../icons/system.ts'
import type { SystemIcon } from '../icons/system.ts'
import Glyph from './Glyph.vue'

defineProps<{ name: SystemIcon }>()

const icons = useSystemIcons()
</script>

<template>
  <Glyph :source="icons[name]" />
</template>
