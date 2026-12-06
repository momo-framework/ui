import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk } from '../crm/desk.ts'

const meta: Meta = {
  title: 'Patterns/App/Command palette',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const commands = [
  { id: 'new-patient', group: 'Actions', label: 'New patient', icon: 'lucide:user-plus', keys: ['N'] },
  { id: 'new-visit', group: 'Actions', label: 'Book a visit', icon: 'lucide:calendar-plus', keys: ['B'] },
  { id: 'call', group: 'Actions', label: 'Call back the oldest missed call', icon: 'lucide:phone-outgoing' },
  { id: 'ani', group: 'Patients', label: 'Ani Petrosyan', icon: 'lucide:user', hint: '+374 91 204 118' },
  { id: 'narek', group: 'Patients', label: 'Narek Avetisyan', icon: 'lucide:user', hint: '+374 99 318 440' },
  { id: 'schedule', group: 'Go to', label: 'Schedule', icon: 'lucide:calendar', keys: ['G', 'S'] },
  { id: 'calls', group: 'Go to', label: 'Calls', icon: 'lucide:phone', keys: ['G', 'C'] },
  { id: 'settings', group: 'Go to', label: 'Settings', icon: 'lucide:settings', keys: ['G', ','] },
]

export const Palette: StoryObj = {
  parameters: note('Ctrl+K from anywhere: actions, patients and pages in one list. Arrows move, Enter runs, Escape closes. The focus stays in the search field, the list follows with aria-activedescendant.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const open = ref(true)
      const query = ref('')
      const active = ref(0)
      const shown = computed(() => commands.filter(c => c.label.toLowerCase().includes(query.value.toLowerCase()) || c.hint?.replace(/\D/g, '').includes(query.value)))
      const groups = computed(() => [...new Set(shown.value.map(c => c.group))].map(group => ({ group, items: shown.value.filter(c => c.group === group) })))
      watch(query, () => (active.value = 0))
      const run = (command = shown.value[active.value]) => {
        if (!command) {
          return
        }
        open.value = false
        toast.info(command.label)
      }
      const onKey = (event: KeyboardEvent) => {
        const count = shown.value.length
        if (event.key === 'ArrowDown' && count) {
          event.preventDefault()
          active.value = (active.value + 1) % count
        }
        if (event.key === 'ArrowUp' && count) {
          event.preventDefault()
          active.value = (active.value - 1 + count) % count
        }
        if (event.key === 'Enter') {
          event.preventDefault()
          run()
        }
      }
      const global = (event: KeyboardEvent) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault()
          open.value = true
        }
      }
      onMounted(() => window.addEventListener('keydown', global))
      onBeforeUnmount(() => window.removeEventListener('keydown', global))
      return { open, query, active, shown, groups, run, onKey }
    },
    template: `
      <DeskShell active="Overview">
        <template #header>
          <Button variant="outline" tone="neutral" style="min-width: 18rem; justify-content: space-between" @click="open = true">
            <span class="sb-row" style="gap: .5rem"><Icon name="lucide:search" />Search or run a command</span><Kbd :keys="['Ctrl', 'K']" />
          </Button>
        </template>
        <PageTitle title="Overview" lead="Press Ctrl+K" />
        <Dialog v-model:open="open" size="md" title="Command palette" :closable="false">
          <div class="sb-palette">
            <Input v-model="query" type="search" placeholder="Type a command, a name or a phone" aria-label="Command" role="combobox" aria-expanded="true" aria-controls="palette-list" :aria-activedescendant="shown[active] ? 'cmd-' + shown[active].id : undefined" autofocus @keydown="onKey">
              <template #leading><Icon name="lucide:search" /></template>
            </Input>
            <div id="palette-list" role="listbox" aria-label="Commands">
              <template v-for="g in groups" :key="g.group">
                <p class="sb-palette__group" role="presentation">{{ g.group }}</p>
                <div v-for="c in g.items" :id="'cmd-' + c.id" :key="c.id" class="sb-palette__item" role="option" :aria-selected="shown[active]?.id === c.id" @click="run(c)" @mousemove="active = shown.indexOf(c)">
                  <Icon :name="c.icon" />
                  <span>{{ c.label }}<small v-if="c.hint" class="sb-muted" dir="ltr"> · {{ c.hint }}</small></span>
                  <Kbd v-if="c.keys" :keys="c.keys" />
                </div>
              </template>
              <EmptyState v-if="shown.length === 0" title="Nothing found" description="Try a name, a phone or a page." />
            </div>
          </div>
          <template #footer><span class="sb-row sb-muted" style="font-size: var(--m-font-size-xs); flex: 1"><Kbd :keys="['↑', '↓']" /> move <Kbd :keys="['Enter']" /> run <Kbd :keys="['Esc']" /> close</span></template>
        </Dialog>
      </DeskShell>`,
  }),
}
