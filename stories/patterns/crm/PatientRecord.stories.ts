import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { history } from '../../data.ts'
import { note } from '../../kit.ts'
import { desk, money } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Patient record',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const visits = [
  { id: 1, date: '2026-11-06 15:00', doctor: 'Dr. Hakobyan', service: 'Filling, two surfaces', status: 'Booked', sum: 28000 },
  { id: 2, date: '2026-10-21 11:30', doctor: 'Dr. Hakobyan', service: 'Cleaning', status: 'Done', sum: 15000 },
  { id: 3, date: '2026-10-02 09:00', doctor: 'Dr. Grigoryan', service: 'Consultation of the orthodontist', status: 'Done', sum: 8000 },
  { id: 4, date: '2026-09-14 16:45', doctor: 'Dr. Hakobyan', service: 'X-ray', status: 'Missed', sum: 0 },
]

const payments = [
  { id: 1, date: '2026-10-21', method: 'Card', sum: 15000, state: 'Paid' },
  { id: 2, date: '2026-10-02', method: 'Cash', sum: 8000, state: 'Paid' },
  { id: 3, date: '2026-09-02', method: 'Bank transfer', sum: 12000, state: 'Waiting' },
]

const files = [
  { id: 1, name: 'X-ray, upper jaw.png', size: '2.4 MB', date: '14 September' },
  { id: 2, name: 'Consent for treatment.pdf', size: '180 KB', date: '2 September' },
  { id: 3, name: 'Plan of the orthodontist.pdf', size: '640 KB', date: '2 October' },
]

const visitTone = (status: string) => ({ Done: 'positive', Booked: 'info', Missed: 'negative' } as Record<string, string>)[status] ?? 'neutral'

export const Record: StoryObj = {
  parameters: note('Who the patient is and what to do next, above the fold: the next visit, the debt, a call. Details and history wait in tabs.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const allergies = ref(['Penicillin', 'Latex'])
      return {
        tab: ref('overview'),
        history,
        visits,
        payments,
        files,
        allergies,
        money,
        visitTone,
        note: ref('Prefers afternoon visits. Afraid of the drill, needs time.'),
        visitColumns: [
          { key: 'date', label: 'When', width: '10rem' },
          { key: 'service', label: 'Service' },
          { key: 'doctor', label: 'Doctor', width: '10rem' },
          { key: 'status', label: 'Status', width: '7rem' },
          { key: 'sum', label: 'Sum', align: 'end', width: '8rem', format: (v: { sum: number }) => (v.sum ? money(v.sum) : '—') },
        ],
        paymentColumns: [
          { key: 'date', label: 'Date', width: '8rem' },
          { key: 'method', label: 'Method' },
          { key: 'state', label: 'State', width: '8rem' },
          { key: 'sum', label: 'Sum', align: 'end', width: '9rem', format: (p: { sum: number }) => money(p.sum) },
        ],
        call: () => toast.info('Calling +374 91 204 118'),
        saved: () => toast.success('Note saved'),
      }
    },
    template: `
      <DeskShell active="Patients">
        <Breadcrumbs :items="[{ label: 'Patients', href: '#' }, { label: 'Ani Petrosyan' }]" />
        <div class="sb-page-title">
          <div class="sb-row" style="gap: 1rem; align-items: center">
            <Avatar name="Ani Petrosyan" size="xl" />
            <div>
              <h1 style="margin: 0; font-size: var(--m-font-size-xxl)">Ani Petrosyan</h1>
              <div class="sb-row" style="margin-top: .375rem"><Badge tone="info" dot>Visit today, 15:00</Badge><span class="sb-muted">34 years · patient since March 2024</span></div>
            </div>
          </div>
          <div class="sb-row">
            <Button variant="outline" tone="neutral" @click="call"><template #leading><Icon name="lucide:phone" /></template>Call</Button>
            <Button variant="outline" tone="neutral"><template #leading><Icon name="lucide:message-square" /></template>SMS</Button>
            <Button><template #leading><Icon name="lucide:calendar-plus" /></template>Book a visit</Button>
          </div>
        </div>
        <Alert tone="warning" title="Debt 12,000 AMD">The transfer of 2 September has not arrived. <template #actions><Button size="sm" variant="outline" tone="neutral">Take payment</Button><Button size="sm" variant="ghost" tone="neutral">Send a reminder</Button></template></Alert>
        <Tabs v-model="tab" :items="[{ value: 'overview', label: 'Overview' }, { value: 'visits', label: 'Visits', count: visits.length }, { value: 'payments', label: 'Payments', count: payments.length }, { value: 'files', label: 'Files', count: files.length }]" label="Patient">
          <template #default="{ value }">
            <div v-if="value === 'overview'" class="sb-columns">
              <div class="sb-stack">
                <Panel title="Details" :level="2">
                  <template #actions><Button size="sm" variant="ghost" tone="neutral"><template #leading><Icon name="lucide:pen-line" /></template>Edit</Button></template>
                  <DescriptionList :items="[
                    { key: 'phone', label: 'Phone', value: '+374 91 204 118', ltr: true },
                    { key: 'birth', label: 'Date of birth', value: '14 March 1991' },
                    { key: 'email', label: 'Email', value: null },
                    { key: 'doctor', label: 'Doctor', value: 'Dr. Hakobyan' },
                    { key: 'source', label: 'Came from', value: 'Instagram' },
                    { key: 'family', label: 'Family', value: 'Mother of Narek Avetisyan' },
                    { key: 'address', label: 'Address', value: '12 Abovyan Street, apt. 4, Yerevan', wide: true },
                  ]" />
                  <Divider style="margin-block: 1.25rem .75rem">Allergies</Divider>
                  <div class="sb-row"><Tag v-for="a in allergies" :key="a" tone="negative" removable @remove="allergies = allergies.filter(x => x !== a)">{{ a }}</Tag><Button size="sm" variant="link">Add</Button></div>
                </Panel>
                <Panel title="Note for the team" :level="2">
                  <Field label="Note" hint="Seen by every doctor and the reception"><Textarea v-model="note" autosize /></Field>
                  <template #footer><Button size="sm" @click="saved">Save the note</Button></template>
                </Panel>
              </div>
              <div class="sb-stack">
                <div class="sb-kpis" style="grid-template-columns: 1fr 1fr">
                  <Stat label="Visits" value="12" hint="since March 2024" />
                  <Stat label="Paid" value="186,000" hint="AMD in total" />
                </div>
                <Panel title="History" :level="2"><Timeline :items="history" /></Panel>
              </div>
            </div>
            <DataTable v-else-if="value === 'visits'" :rows="visits" :columns="visitColumns" row-key="id" clickable label="Visits">
              <template #cell-status="{ row }"><Badge :tone="visitTone(row.status)" dot>{{ row.status }}</Badge></template>
            </DataTable>
            <div v-else-if="value === 'payments'" class="sb-stack">
              <div class="sb-kpis"><Stat label="Paid" value="23,000 AMD" /><Stat label="Waiting" value="12,000 AMD" /><Stat label="Balance" value="−12,000 AMD" invert /></div>
              <DataTable :rows="payments" :columns="paymentColumns" row-key="id" label="Payments">
                <template #cell-state="{ row }"><Badge :tone="row.state === 'Paid' ? 'positive' : 'warning'" dot>{{ row.state }}</Badge></template>
              </DataTable>
            </div>
            <Panel v-else title="Files" :level="2">
              <template #actions><Button size="sm" variant="outline" tone="neutral"><template #leading><Icon name="lucide:upload" /></template>Upload</Button></template>
              <ul class="sb-lines">
                <li v-for="file in files" :key="file.id">
                  <Icon name="lucide:file-text" />
                  <span class="sb-lines__grow"><span>{{ file.name }}</span><small>{{ file.size }} · {{ file.date }}</small></span>
                  <Button square size="sm" variant="ghost" tone="neutral" :aria-label="'Download ' + file.name"><Icon name="lucide:download" /></Button>
                </li>
              </ul>
            </Panel>
          </template>
        </Tabs>
      </DeskShell>`,
  }),
}
