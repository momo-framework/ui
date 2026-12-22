<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useConfig, useT } from '../config.ts'
import { searchText } from '../composables/search.ts'
import { composing } from '../composables/keys.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import { ICON } from '../icons/lucide.ts'
import type { IconSource } from '../icons/types.ts'
import Dialog from './Dialog.vue'
import Glyph from './Glyph.vue'
import Icon from './Icon.vue'
import Kbd from './Kbd.vue'
import ScrollBars from './ScrollBars.vue'
import Spinner from './Spinner.vue'

export interface PaletteCommand {
  id: string
  label: string
  group?: string
  description?: string
  icon?: IconSource
  hint?: string
  keywords?: string[]
  disabled?: boolean
}

const props = withDefaults(defineProps<{
  commands: PaletteCommand[]
  placeholder?: string
  shortcut?: string | false
  loading?: boolean
  filtering?: 'local' | 'server'
  pt?: PassThrough<'root' | 'search' | 'input' | 'spinner' | 'list' | 'group' | 'option' | 'label' | 'description' | 'icon' | 'hint' | 'empty' | 'footer' | 'key'>
  unstyled?: boolean
}>(), { shortcut: 'k', filtering: 'local' })

const open = defineModel<boolean>('open', { default: false })

const query = defineModel<string>('query', { default: '' })

const emit = defineEmits<{ run: [command: PaletteCommand], search: [query: string] }>()

const part = usePart('command-palette', props)
const t = useT()
const config = useConfig()
const id = useId()
const active = ref(-1)

const server = computed(() => props.filtering === 'server')

const haystacks = computed(() => {
  const locale = config.i18n.locale.value
  return new Map(props.commands.map(command => [command, searchText([command.label, command.group ?? '', command.description ?? '', ...(command.keywords ?? [])].join(' '), locale)]))
})

const matched = computed(() => {
  if (server.value) {
    return props.commands
  }
  const words = searchText(query.value, config.i18n.locale.value).split(/\s+/).filter(Boolean)
  const known = haystacks.value
  return props.commands.filter(command => words.every(word => (known.get(command) as string).includes(word)))
})

const view = computed(() => {
  const out = new Map<string, PaletteCommand[]>()
  for (const command of matched.value) {
    const name = command.group ?? ''
    const items = out.get(name)
    if (items) {
      items.push(command)
    }
    else {
      out.set(name, [command])
    }
  }
  const found: PaletteCommand[] = []
  const groups = [...out.entries()].map(([name, commands]) => ({ name, items: commands.map(command => ({ command, at: found.push(command) - 1 })) }))
  return { groups, found }
})

const groups = computed(() => view.value.groups)
const found = computed(() => view.value.found)

watch(query, (value) => {
  active.value = firstEnabled()
  emit('search', value)
})

watch(() => props.commands, () => {
  active.value = firstEnabled()
})

const firstEnabled = () => found.value.findIndex(command => !command.disabled)

active.value = firstEnabled()

watch(open, (value) => {
  if (value) {
    if (server.value && query.value === '') {
      emit('search', '')
    }
    query.value = ''
    active.value = firstEnabled()
  }
})

function run(command: PaletteCommand | undefined): void {
  if (!command || command.disabled) {
    return
  }
  open.value = false
  emit('run', command)
}

function step(by: number): void {
  const list = found.value
  if (list.every(command => command.disabled)) {
    return
  }
  let next = active.value
  for (let tries = 0; tries < list.length; tries++) {
    next = (next + by + list.length) % list.length
    if (list[next]?.disabled !== true) {
      break
    }
  }
  active.value = next
}

watch(active, (value) => {
  void nextTick(() => document.getElementById(`${id}-option-${value}`)?.scrollIntoView({ block: 'nearest' }))
})

function edge(direction: 1 | -1): void {
  const list = direction === 1 ? found.value : [...found.value].reverse()
  const at = list.findIndex(command => !command.disabled)
  if (at >= 0) {
    active.value = direction === 1 ? at : found.value.length - 1 - at
  }
}

function keydown(event: KeyboardEvent): void {
  if (composing(event)) {
    return
  }
  const actions: Record<string, () => void> = {
    ArrowDown: () => step(1),
    ArrowUp: () => step(-1),
    Home: () => edge(1),
    End: () => edge(-1),
    Enter: () => run(found.value[active.value]),
  }
  const action = actions[event.key]
  if (action) {
    event.preventDefault()
    action()
  }
}

function pressed(event: KeyboardEvent, key: string): boolean {
  const wanted = key.toLowerCase()
  return event.key.toLowerCase() === wanted || (/^[a-z]$/.test(wanted) && event.code === `Key${wanted.toUpperCase()}`)
}

function global(event: KeyboardEvent): void {
  if (props.shortcut && (event.metaKey || event.ctrlKey) && !event.altKey && pressed(event, props.shortcut)) {
    event.preventDefault()
    open.value = !open.value
  }
}

onMounted(() => window.addEventListener('keydown', global))
onBeforeUnmount(() => window.removeEventListener('keydown', global))
</script>

<template>
  <Dialog v-model:open="open" :closable="false" size="md" :pt="{ root: { 'data-palette': '' }, panel: { 'aria-label': t('command_palette') }, body: part('root') }">
    <div v-bind="part('search')">
      <Icon :name="ICON.search" />
      <input
        v-model="query"
        v-bind="part('input')"
        type="text"
        role="combobox"
        autofocus
        autocomplete="off"
        spellcheck="false"
        :placeholder="placeholder ?? t('command_placeholder')"
        :aria-label="t('command_palette')"
        aria-expanded="true"
        :aria-controls="`${id}-list`"
        :aria-activedescendant="active >= 0 ? `${id}-option-${active}` : undefined"
        @keydown="keydown"
      />
      <Spinner v-if="loading" v-bind="part('spinner')" size="sm" :unstyled="unstyled" />
    </div>
    <div :id="`${id}-list`" v-bind="part('list')" role="listbox" :aria-label="t('command_palette')" :aria-busy="loading ? 'true' : undefined">
      <div v-for="group in groups" :key="group.name" v-bind="part('group')" role="group" :aria-label="group.name || undefined">
        <div v-if="group.name" v-bind="part('hint', { heading: true })" aria-hidden="true">{{ group.name }}</div>
        <div
          v-for="{ command, at } in group.items"
          :id="`${id}-option-${at}`"
          :key="command.id"
          v-bind="part('option', { active: at === active, disabled: command.disabled })"
          role="option"
          :aria-selected="at === active"
          :aria-disabled="command.disabled ? 'true' : undefined"
          @click="run(command)"
          @mousemove="command.disabled || (active = at)"
        >
          <span v-if="command.icon" v-bind="part('icon')"><Glyph :source="command.icon" /></span>
          <span v-bind="part('label')">
            <span>{{ command.label }}</span>
            <span v-if="command.description" v-bind="part('description')">{{ command.description }}</span>
          </span>
          <Kbd v-if="command.hint">{{ command.hint }}</Kbd>
        </div>
      </div>
      <p v-if="found.length === 0 && !loading" v-bind="part('empty')" role="status">{{ t('no_results') }}</p>
      <ScrollBars v-if="!part.unstyled.value" />
    </div>
    <div v-bind="part('footer')" aria-hidden="true">
      <span v-bind="part('key')"><Kbd :keys="['↑', '↓']" />{{ t('command_move') }}</span>
      <span v-bind="part('key')"><Kbd :keys="['↵']" />{{ t('command_open') }}</span>
      <span v-bind="part('key')"><Kbd :keys="['Esc']" />{{ t('close') }}</span>
    </div>
  </Dialog>
</template>
