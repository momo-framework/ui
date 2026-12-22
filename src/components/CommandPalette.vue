<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { useConfig, useT } from '../state/kit.ts'
import { searchText } from '../lib/search.ts'
import { composing } from '../lib/keys.ts'
import { useVirtual } from '../composables/virtual.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import * as ICON from '../icons/glyphs.ts'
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
  virtual?: boolean
  pt?: PassThrough<'root' | 'search' | 'input' | 'spinner' | 'list' | 'group' | 'option' | 'label' | 'description' | 'icon' | 'hint' | 'empty' | 'footer' | 'key' | 'spacer'>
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

type Line = { kind: 'group', name: string, key: string } | { kind: 'option', command: PaletteCommand, at: number, key: string }

const lines = computed(() => groups.value.flatMap((group, index): Line[] => [
  ...(group.name ? [{ kind: 'group' as const, name: group.name, key: `group:${index}` }] : []),
  ...group.items.map(({ command, at }) => ({ kind: 'option' as const, command, at, key: `option:${command.id}` })),
]))
const lineOf = computed(() => new Map(lines.value.flatMap((line, index) => (line.kind === 'option' ? [[line.at, index] as const] : []))))
const list = ref<HTMLElement>()
const virtualizer = useVirtual({
  enabled: () => Boolean(props.virtual) && open.value,
  count: () => lines.value.length,
  scroller: () => list.value,
  list: () => list.value,
  keys: () => lines.value.map(line => line.key),
  estimate: 40,
})
const drawn = computed(() => lines.value.slice(virtualizer.range.value.start, virtualizer.range.value.end))
const PAGE = 10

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
  virtualizer.scrollTo(lineOf.value.get(value) ?? -1)
  void nextTick(() => document.getElementById(`${id}-option-${value}`)?.scrollIntoView({ block: 'nearest' }))
})

function page(by: 1 | -1): void {
  const items = found.value
  const target = Math.min(items.length - 1, Math.max(0, active.value + by * PAGE))
  for (const direction of [by, -by]) {
    for (let at = target; at >= 0 && at < items.length; at += direction) {
      if (!items[at]?.disabled) {
        active.value = at
        return
      }
    }
  }
}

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
    PageDown: () => page(1),
    PageUp: () => page(-1),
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
    <div :id="`${id}-list`" ref="list" v-bind="part('list', { virtual })" role="listbox" :aria-label="t('command_palette')" :aria-busy="loading ? 'true' : undefined">
      <template v-if="virtual">
        <div v-if="virtualizer.before.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.before.value}px` }" />
        <template v-for="line in drawn" :key="line.key">
          <div v-if="line.kind === 'group'" v-bind="part('hint', { heading: true })" role="presentation">{{ line.name }}</div>
          <div
            v-else
            :id="`${id}-option-${line.at}`"
            v-bind="part('option', { active: line.at === active, disabled: line.command.disabled })"
            role="option"
            :aria-setsize="found.length"
            :aria-posinset="line.at + 1"
            :aria-selected="line.at === active"
            :aria-disabled="line.command.disabled ? 'true' : undefined"
            @click="run(line.command)"
            @mousemove="line.command.disabled || (active = line.at)"
          >
            <span v-if="line.command.icon" v-bind="part('icon')"><Glyph :source="line.command.icon" /></span>
            <span v-bind="part('label')">
              <span>{{ line.command.label }}</span>
              <span v-if="line.command.description" v-bind="part('description')">{{ line.command.description }}</span>
            </span>
            <Kbd v-if="line.command.hint">{{ line.command.hint }}</Kbd>
          </div>
        </template>
        <div v-if="virtualizer.after.value > 0" v-bind="part('spacer')" role="presentation" :style="{ height: `${virtualizer.after.value}px` }" />
      </template>
      <div v-for="group in (virtual ? [] : groups)" :key="group.name" v-bind="part('group')" role="group" :aria-label="group.name || undefined">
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
