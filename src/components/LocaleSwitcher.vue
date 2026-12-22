<script setup lang="ts">
import { computed } from 'vue'
import { useT } from '../config.ts'
import { useLocale } from '../composables/locale.ts'
import type { LocaleOption } from '../composables/locale.ts'
import { withViewTransition } from '../composables/view-transition.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Button from './Button.vue'
import * as ICON from '../icons/glyphs.ts'
import Icon from './Icon.vue'
import Menu from './Menu.vue'

const props = withDefaults(defineProps<{
  locales?: string[]
  display?: 'icon' | 'code' | 'name'
  size?: 'sm' | 'md'
  animated?: boolean
  pt?: PassThrough<'root'>
  unstyled?: boolean
}>(), { display: 'code', size: 'md', animated: true })

const emit = defineEmits<{ change: [code: string] }>()

const part = usePart('locale-switcher', props)
const t = useT()
const locale = useLocale()

const offered = computed<LocaleOption[]>(() => {
  const all = locale.locales.value
  return props.locales ? props.locales.map(code => all.find(l => l.code === code)).filter((l): l is LocaleOption => Boolean(l)) : all
})

const choose = (code: string) => {
  if (code === locale.code.value) {
    return
  }
  const apply = () => locale.set(code)
  if (props.animated) {
    withViewTransition(apply)
  }
  else {
    apply()
  }
  emit('change', code)
}

const items = computed(() => offered.value.map(l => ({ label: l.name, checked: l.code === locale.code.value, onSelect: () => choose(l.code) })))
const current = computed(() => offered.value.find(l => l.code === locale.code.value) ?? { code: locale.code.value, name: locale.code.value, dir: 'ltr' as const })
</script>

<template>
  <span v-bind="part('root', { display })">
    <Menu :items="items" :label="t('language')" :unstyled="unstyled">
      <template #trigger="{ props: trigger }">
        <Button
          v-bind="trigger"
          variant="ghost"
          tone="neutral"
          :size="size"
          :square="display === 'icon'"
          :unstyled="unstyled"
          :aria-label="display === 'code' ? `${current.code.toUpperCase()}, ${t('language')}: ${current.name}` : `${t('language')}: ${current.name}`"
          :lang="current.code"
        >
          <template v-if="display !== 'icon'" #leading><Icon :name="ICON.globe" /></template>
          <Icon v-if="display === 'icon'" :name="ICON.globe" />
          <template v-else>{{ display === 'code' ? current.code.toUpperCase() : current.name }}</template>
        </Button>
      </template>
    </Menu>
  </span>
</template>
