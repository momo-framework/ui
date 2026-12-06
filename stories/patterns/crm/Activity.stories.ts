import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Activity',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const events = [
  { id: 1, day: 'Today', who: 'Lilit Sargsyan', kind: 'visits', title: 'Moved the visit of Ani Petrosyan', description: 'From 10:30 to 15:00 with Dr. Hakobyan.', time: 'Today, 10:44', datetime: '2026-11-06T10:44', tone: 'info' },
  { id: 2, day: 'Today', who: 'Lilit Sargsyan', kind: 'calls', title: 'Answered a call from Ani Petrosyan', description: '4 min 12 s on line 2.', time: 'Today, 10:42', datetime: '2026-11-06T10:42', tone: 'positive' },
  { id: 3, day: 'Today', who: 'Vahe Sargsyan', kind: 'team', title: 'Invited gayane@smile.am as a doctor', time: 'Today, 09:20', datetime: '2026-11-06T09:20' },
  { id: 4, day: 'Yesterday', who: 'System', kind: 'calls', title: 'Missed a call from +374 77 330 019', description: 'Nobody answered on line 1.', time: 'Yesterday, 18:05', datetime: '2026-11-05T18:05', tone: 'negative' },
  { id: 5, day: 'Yesterday', who: 'Aram Hakobyan', kind: 'money', title: 'Took 15,000 AMD from Gor Vardanyan', description: 'Card, visit of 5 November.', time: 'Yesterday, 17:30', datetime: '2026-11-05T17:30', tone: 'positive' },
  { id: 6, day: 'Yesterday', who: 'Vahe Sargsyan', kind: 'team', title: 'Blocked Anahit Grigoryan', description: 'Reason: left the clinic.', time: 'Yesterday, 12:00', datetime: '2026-11-05T12:00', tone: 'warning' },
]

export const Log: StoryObj = {
  parameters: note('Who did what and when, grouped by day. Filters by kind and by person narrow it without leaving the page.'),
  render: () => ({
    components: desk,
    setup() {
      const kinds = ref<string[]>([])
      const who = ref<string | null>(null)
      const shown = computed(() => events.filter(e => (kinds.value.length === 0 || kinds.value.includes(e.kind)) && (who.value === null || e.who === who.value)))
      const days = computed(() => [...new Set(shown.value.map(e => e.day))].map(day => ({ day, items: shown.value.filter(e => e.day === day) })))
      return {
        kinds,
        who,
        days,
        people: [...new Set(events.map(e => e.who))].map(name => ({ value: name, label: name })),
        options: [{ value: 'visits', label: 'Visits' }, { value: 'calls', label: 'Calls' }, { value: 'money', label: 'Money' }, { value: 'team', label: 'Team' }],
      }
    },
    template: `
      <DeskShell active="Activity">
        <PageTitle title="Activity" lead="Everything that changed in the clinic">
          <Button variant="outline" tone="neutral"><template #leading><Icon name="lucide:download" /></template>Export</Button>
        </PageTitle>
        <div class="sb-row">
          <div style="width: 18rem"><Select v-model="kinds" :options="options" multiple placeholder="Any kind" aria-label="Kind" clearable /></div>
          <div style="width: 16rem"><Select v-model="who" :options="people" placeholder="Anyone" aria-label="Who" clearable /></div>
        </div>
        <Panel v-for="group in days" :key="group.day" :title="group.day" :level="2"><Timeline :items="group.items" /></Panel>
        <EmptyState v-if="days.length === 0" title="Nothing for these filters" description="Clear a filter to see more.">
          <template #icon><Icon name="lucide:history" /></template>
        </EmptyState>
      </DeskShell>`,
  }),
}
