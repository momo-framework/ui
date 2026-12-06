<script setup lang="ts">
import { computed, markRaw, toRaw } from 'vue'
import type { Component } from 'vue'
import { isIconProp } from '../icons/resolve.ts'
import type { IconSource } from '../icons/types.ts'
import Icon from './Icon.vue'

const props = defineProps<{ source: IconSource }>()

const component = computed(() => markRaw(toRaw(props.source) as Component))
</script>

<template>
  <Icon v-if="isIconProp(source)" :name="source" />
  <component :is="component" v-else class="m-icon" aria-hidden="true" />
</template>
