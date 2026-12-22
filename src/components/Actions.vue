<script setup lang="ts">
import { computed, getCurrentInstance, inject } from 'vue'
import { useFitting } from '../composables/room.ts'
import { useT } from '../state/kit.ts'
import { useDefaults } from '../state/defaults.ts'
import { ACTIONS_HOST } from '../state/actions.ts'
import type { Tone } from '../state/toast.ts'
import type { ControlSize } from '../scale.ts'
import * as ICON from '../icons/glyphs.ts'
import Button from './Button.vue'
import type { ButtonProps } from './Button.vue'
import Menu from './Menu.vue'
import type { MenuItem } from './Menu.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  items: MenuItem[]
  compact?: boolean
  variant?: ButtonProps['variant']
  tone?: Tone
  size?: ControlSize
  unstyled?: boolean
}>()

const emit = defineEmits<{ select: [item: MenuItem] }>()

const t = useT()
const look = useDefaults('Button', props, { variant: 'ghost' as NonNullable<ButtonProps['variant']>, tone: 'neutral' as Tone, size: 'md' as ControlSize })
const instance = getCurrentInstance()
inject(ACTIONS_HOST, null)?.()

const count = useFitting({
  count: () => props.items.length,
  look: () => props.items.map(({ label, icon, items }) => `${label}|${Boolean(icon)}|${Boolean(items)}`).concat(String(props.compact), look.value.size, String(props.unstyled)).join('\n'),
  host: () => (instance?.vnode.el as Node | null)?.parentElement,
  own: '[data-action]',
})
const shown = computed(() => props.items.slice(0, count.value))
const rest = computed(() => props.items.slice(count.value))

const lookOf = (item: MenuItem) => {
  const bare = Boolean(props.compact && item.icon)
  return {
    'variant': look.value.variant,
    'tone': item.tone ?? look.value.tone,
    'size': look.value.size,
    'icon': item.icon,
    'disabled': item.disabled,
    'unstyled': props.unstyled,
    'aria-label': bare ? item.label : undefined,
    'aria-pressed': item.checked,
    'title': bare ? item.label : undefined,
  }
}

function run(item: MenuItem): void {
  item.onSelect?.()
  emit('select', item)
}
</script>

<template>
  <template v-for="(item, index) in shown" :key="item.id ?? index">
    <Menu v-if="item.items" :items="item.items" :label="item.label" :unstyled="unstyled" :data-action="index" @select="emit('select', $event)">
      <template #trigger="{ props: trigger }">
        <Button v-bind="{ ...trigger, ...lookOf(item) }" :trailing-icon="ICON.chevronDown"><template v-if="!(compact && item.icon)" #default>{{ item.label }}</template></Button>
      </template>
    </Menu>
    <Button v-else v-bind="lookOf(item)" :as="item.href ? 'a' : 'button'" :href="item.href" :target="item.target" :data-action="index" @click="run(item)">
      <template v-if="!(compact && item.icon)" #default>{{ item.label }}</template>
    </Button>
  </template>
  <Menu v-if="rest.length > 0" :items="rest" :label="t('more')" :unstyled="unstyled" data-action="more" @select="emit('select', $event)">
    <template #trigger="{ props: trigger }">
      <Button v-bind="trigger" :variant="look.variant" :tone="look.tone" :size="look.size" :icon="ICON.ellipsis" :unstyled="unstyled" :aria-label="t('more')" :title="t('more')" />
    </template>
  </Menu>
</template>
