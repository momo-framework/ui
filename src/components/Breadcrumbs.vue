<script setup lang="ts">
import { computed, resolveDynamicComponent } from 'vue'
import { useT } from '../state/kit.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'

export interface Crumb {
  label: string
  to?: string | Record<string, unknown>
  href?: string
}

const props = defineProps<{
  items: Crumb[]
  pt?: PassThrough<'root' | 'list' | 'item' | 'link' | 'current' | 'separator'>
  unstyled?: boolean
}>()

const part = usePart('breadcrumbs', props)
const t = useT()

const routerLink = computed(() => {
  const found = resolveDynamicComponent('RouterLink')
  return typeof found === 'string' ? null : found
})
</script>

<template>
  <nav v-bind="part('root')" :aria-label="t('breadcrumbs')">
    <ol v-bind="part('list')">
      <li v-for="(item, index) in items" :key="`${index}-${item.label}`" v-bind="part('item')">
        <span v-if="index > 0" v-bind="part('separator')" aria-hidden="true"><Icon :name="ICON.chevronRight" /></span>
        <span v-if="index === items.length - 1" v-bind="part('current')" aria-current="page" :title="item.label">{{ item.label }}</span>
        <component :is="routerLink" v-else-if="item.to && routerLink" :to="item.to" v-bind="part('link')">{{ item.label }}</component>
        <a v-else-if="item.href || typeof item.to === 'string'" :href="item.href ?? (item.to as string)" v-bind="part('link')">{{ item.label }}</a>
        <span v-else v-bind="part('link')">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>
