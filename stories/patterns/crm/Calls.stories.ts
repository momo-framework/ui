import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Calls',
  tags: ['!autodocs'],
}
export default meta

const windowStyle = 'width: min(24rem, 100%); padding: 1.25rem; border-radius: var(--m-radius-surface); background: var(--m-surface-overlay); color: var(--m-text-default); box-shadow: var(--m-shadow-floating); font-family: var(--m-font-sans)'

function useTimer() {
  const seconds = ref(0)
  const timer = setInterval(() => seconds.value++, 1000)
  onBeforeUnmount(() => clearInterval(timer))
  const clock = computed(() => `${String(Math.floor(seconds.value / 60)).padStart(2, '0')}:${String(seconds.value % 60).padStart(2, '0')}`)
  return { clock }
}

export const Incoming: StoryObj = {
  parameters: note('A floating window over the work: who calls, why it matters, two actions. The known patient comes with the next visit and the debt.'),
  render: () => ({
    components: desk,
    setup: () => ({ windowStyle }),
    template: `
      <ThemeScope scheme="dark" :style="windowStyle">
        <div class="sb-stack">
          <div class="sb-row" style="justify-content: space-between"><span class="sb-caption">Incoming call · line 2</span><Kbd :keys="['Ctrl', 'Enter']" /></div>
          <div class="sb-row" style="gap: .75rem; flex-wrap: nowrap">
            <Avatar name="Ani Petrosyan" size="lg" />
            <div><strong style="font-size: var(--m-font-size-lg)">Ani Petrosyan</strong><div dir="ltr" class="sb-muted sb-num">+374 91 204 118</div></div>
          </div>
          <DescriptionList layout="inline" :columns="1" :items="[{ key: 'v', label: 'Next visit', value: 'Today, 15:00' }, { key: 'd', label: 'Debt', value: '12,000 AMD' }]" />
          <div class="sb-row"><Button style="flex: 1"><template #leading><Icon name="lucide:phone" /></template>Answer</Button><Button variant="soft" tone="negative"><template #leading><Icon name="lucide:phone-off" /></template>Decline</Button></div>
        </div>
      </ThemeScope>`,
  }),
}

export const Unknown: StoryObj = {
  parameters: note('A number nobody knows: offer to create the patient right from the call.'),
  render: () => ({
    components: desk,
    setup: () => ({ windowStyle }),
    template: `
      <ThemeScope scheme="dark" :style="windowStyle">
        <div class="sb-stack">
          <span class="sb-caption">Incoming call · line 1</span>
          <div class="sb-row" style="gap: .75rem; flex-wrap: nowrap">
            <span class="sb-check__mark" style="width: 3rem; height: 3rem"><Icon name="lucide:user-round-search" /></span>
            <div><strong style="font-size: var(--m-font-size-lg)" dir="ltr">+374 77 330 019</strong><div class="sb-muted">Not in the base · called twice this week</div></div>
          </div>
          <div class="sb-row"><Button style="flex: 1"><template #leading><Icon name="lucide:phone" /></template>Answer</Button><Button variant="soft" tone="negative" aria-label="Decline" square><Icon name="lucide:phone-off" /></Button></div>
          <Button variant="ghost" tone="neutral" size="sm"><template #leading><Icon name="lucide:user-plus" /></template>Create a patient with this number</Button>
        </div>
      </ThemeScope>`,
  }),
}

export const InProgress: StoryObj = {
  parameters: note('During the call: the timer, mute, hold and transfer, and a note that is saved with the call.'),
  render: () => ({
    components: desk,
    setup: () => ({ ...useTimer(), windowStyle, muted: ref(false), held: ref(false), text: ref(''), agents: [{ label: 'Lilit, reception', onSelect: () => undefined }, { label: 'Dr. Hakobyan', onSelect: () => undefined }, { label: 'Line of the director', onSelect: () => undefined }] }),
    template: `
      <ThemeScope scheme="dark" :style="windowStyle">
        <div class="sb-stack">
          <div class="sb-row" style="justify-content: space-between">
            <span class="sb-row" style="gap: .5rem"><Badge :tone="held ? 'warning' : 'positive'" dot>{{ held ? 'On hold' : 'Talking' }}</Badge><span class="sb-num" aria-live="off">{{ clock }}</span></span>
            <span class="sb-caption">Line 2</span>
          </div>
          <div class="sb-person"><Avatar name="Ani Petrosyan" /><span><strong>Ani Petrosyan</strong><small dir="ltr">+374 91 204 118</small></span></div>
          <div class="sb-row" style="justify-content: space-between">
            <ToggleButton v-model:pressed="muted" square :aria-label="muted ? 'Unmute' : 'Mute'"><Icon :name="muted ? 'lucide:mic-off' : 'lucide:mic'" /></ToggleButton>
            <ToggleButton v-model:pressed="held" square :aria-label="held ? 'Resume' : 'Hold'"><Icon name="lucide:pause" /></ToggleButton>
            <Menu :items="agents" label="Transfer to">
              <template #trigger="{ props }"><Button v-bind="props" variant="outline" tone="neutral"><template #leading><Icon name="lucide:phone-forwarded" /></template>Transfer</Button></template>
            </Menu>
            <Button tone="negative" square aria-label="Hang up"><Icon name="lucide:phone-off" /></Button>
          </div>
          <Field label="Note" hint="Saved with the call"><Textarea v-model="text" :rows="2" autosize placeholder="Asked to move the visit" /></Field>
        </div>
      </ThemeScope>`,
  }),
}

export const AfterCall: StoryObj = {
  parameters: note('Right after the call: the outcome in one click, so reports know why people call.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      return { outcome: ref('moved'), callback: ref(false), done: () => toast.success('Call saved') }
    },
    template: `
      <Panel title="Call with Ani Petrosyan" description="4 min 12 s · line 2 · answered by Lilit" style="max-width: 32rem">
        <div class="sb-stack">
          <RadioGroup v-model="outcome" label="Outcome" :options="[
            { value: 'booked', label: 'Booked a visit' },
            { value: 'moved', label: 'Moved a visit', description: 'From 10:30 to 15:00 with Dr. Hakobyan' },
            { value: 'question', label: 'Asked a question' },
            { value: 'nothing', label: 'Nothing came of it' },
          ]" />
          <Switch v-model="callback" label="Call back later" />
        </div>
        <template #footer><Button variant="ghost" tone="neutral">Skip</Button><Button @click="done">Save</Button></template>
      </Panel>`,
  }),
}

export const Missed: StoryObj = {
  parameters: { ...note('Missed calls in the order to call back: the oldest first, with the attempts already made.'), bleed: true },
  render: () => ({
    components: desk,
    setup: () => ({
      rows: [
        { id: 1, who: 'Narek Avetisyan', phone: '+374 99 318 440', when: '09:12', waited: '2 h 40 min', tries: 2 },
        { id: 2, who: '+374 77 330 019', phone: '+374 77 330 019', when: '10:05', waited: '1 h 47 min', tries: 0 },
        { id: 3, who: 'Sona Mkrtchyan', phone: '+374 94 410 227', when: '11:30', waited: '22 min', tries: 1 },
      ],
      columns: [
        { key: 'who', label: 'Who', width: '35%' },
        { key: 'when', label: 'Called', width: '6rem' },
        { key: 'waited', label: 'Waits', width: '9rem' },
        { key: 'tries', label: 'Tried', width: '6rem', align: 'end' },
        { key: 'actions', label: '', width: '8rem', align: 'end' },
      ],
    }),
    template: `
      <DeskShell active="Calls">
        <PageTitle title="Call back" lead="3 people waiting, the oldest for almost 3 hours" />
        <DataTable :rows="rows" :columns="columns" row-key="id" label="Missed calls">
          <template #cell-who="{ row }"><span class="sb-person"><Icon name="lucide:phone-missed" style="color: var(--m-negative-text)" /><span><span>{{ row.who }}</span><small dir="ltr">{{ row.phone }}</small></span></span></template>
          <template #cell-waited="{ row }"><Badge :tone="row.tries === 0 ? 'negative' : 'warning'">{{ row.waited }}</Badge></template>
          <template #cell-actions="{ row }"><Button size="sm" variant="soft"><template #leading><Icon name="lucide:phone-outgoing" /></template>Call back</Button></template>
        </DataTable>
      </DeskShell>`,
  }),
}
