import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { note } from '../../kit.ts'
import { desk } from '../crm/desk.ts'

const meta: Meta = {
  title: 'Patterns/App/Notifications',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const initial = [
  { id: 1, icon: 'lucide:phone-missed', tone: 'negative', title: 'Missed call from Narek Avetisyan', time: '2 min ago', unread: true },
  { id: 2, icon: 'lucide:calendar-clock', tone: 'warning', title: 'Narek Avetisyan has not confirmed the visit at 12:00', time: '15 min ago', unread: true },
  { id: 3, icon: 'lucide:message-square', tone: 'info', title: 'Ani Petrosyan wrote: "Can I come at three?"', time: '1 h ago', unread: true },
  { id: 4, icon: 'lucide:user-check', tone: 'positive', title: 'gayane@smile.am joined the team', time: 'Yesterday', unread: false },
  { id: 5, icon: 'lucide:receipt', tone: 'positive', title: 'Payment of 15,000 AMD from Gor Vardanyan', time: 'Yesterday', unread: false },
]

export const Bell: StoryObj = {
  parameters: note('A bell in the header with the count of the unread. The list opens in a popover; reading an item clears its dot, "Mark all read" clears the count.'),
  render: () => ({
    components: desk,
    setup() {
      const items = ref(initial.map(item => ({ ...item })))
      const tab = ref('all')
      const unread = computed(() => items.value.filter(i => i.unread).length)
      const shown = computed(() => (tab.value === 'all' ? items.value : items.value.filter(i => i.unread)))
      return { items, tab, unread, shown, open: ref(true), readAll: () => items.value.forEach(i => (i.unread = false)) }
    },
    template: `
      <DeskShell active="Overview">
        <template #header>
          <span style="flex: 1" />
          <Popover v-model:open="open" placement="bottom-end" width="26rem" title="Notifications">
            <template #trigger="{ props }">
              <Button v-bind="props" square variant="ghost" tone="neutral" :aria-label="unread ? 'Notifications, ' + unread + ' unread' : 'Notifications'" style="position: relative">
                <Icon name="lucide:bell" />
                <Badge v-if="unread" tone="negative" variant="solid" style="position: absolute; inset-block-start: -2px; inset-inline-end: -2px; min-width: 1.125rem; padding-inline: .25rem">{{ unread }}</Badge>
              </Button>
            </template>
            <div class="sb-stack-sm">
              <div class="sb-row" style="justify-content: space-between">
                <SegmentedControl v-model="tab" size="sm" label="Show" :options="[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]" />
                <Button size="sm" variant="link" :disabled="!unread" @click="readAll">Mark all read</Button>
              </div>
              <ul class="sb-lines">
                <li v-for="item in shown" :key="item.id" :style="{ cursor: 'pointer' }" @click="item.unread = false">
                  <span class="sb-check__mark" :data-tone="item.tone" style="background: var(--m-tone-subtle); color: var(--m-tone-text)"><Icon :name="item.icon" /></span>
                  <span class="sb-lines__grow"><span :style="{ fontWeight: item.unread ? 'var(--m-font-weight-medium)' : undefined }">{{ item.title }}</span><small>{{ item.time }}</small></span>
                  <Badge v-if="item.unread" tone="primary" dot><span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">Unread</span></Badge>
                </li>
              </ul>
              <EmptyState v-if="shown.length === 0" title="All read" description="New events show up here." />
            </div>
          </Popover>
        </template>
        <PageTitle title="Overview" />
      </DeskShell>`,
  }),
}
