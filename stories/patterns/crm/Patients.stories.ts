import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useConfirm, useToast } from '../../../src/index.ts'
import { doctors, patients, tone } from '../../data.ts'
import type { Patient } from '../../data.ts'
import { note } from '../../kit.ts'
import { desk, money } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Patients',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const columns = [
  { key: 'name', label: 'Patient', sortable: true, width: '30%' },
  { key: 'phone', label: 'Phone', width: '11rem' },
  { key: 'doctor', label: 'Doctor', sortable: true },
  { key: 'status', label: 'Status', width: '8rem' },
  { key: 'debt', label: 'Debt', align: 'end', width: '9rem', sortable: true, format: (r: Patient) => money(r.debt) },
  { key: 'actions', label: '', width: '5.5rem', align: 'end' },
]

function usePatients() {
  const toast = useToast()
  const confirm = useConfirm()
  const rows = ref([...patients])
  const tab = ref('all')
  const query = ref('')
  const doctor = ref<string | null>(null)
  const selection = ref<number[]>([])
  const loading = ref(false)
  const creating = ref(false)
  const opened = ref<Patient | null>(null)
  const draft = ref({ name: '', phone: '', doctor: null as string | null })
  const doctorName = computed(() => doctors.find(d => d.value === doctor.value)?.label)
  const shown = computed(() => rows.value.filter(r =>
    (tab.value === 'all' || (tab.value === 'waiting' ? r.status === 'Waiting' : r.debt > 0))
    && (doctorName.value === undefined || r.doctor === doctorName.value)
    && (query.value === '' || r.name.toLowerCase().includes(query.value.toLowerCase()) || r.phone.replace(/\D/g, '').endsWith(query.value.replace(/\D/g, '')))))
  const reload = () => {
    loading.value = true
    setTimeout(() => (loading.value = false), 900)
  }
  const removeMany = async (ids: number[]) => {
    const many = ids.length > 1
    const ok = await confirm({
      title: many ? `Delete ${ids.length} patients?` : `Delete ${rows.value.find(r => r.id === ids[0])?.name}?`,
      description: 'Visits and calls stay in the reports.',
      confirmLabel: many ? `Delete ${ids.length}` : 'Delete',
      tone: 'negative',
    })
    if (!ok) {
      return
    }
    const removed = rows.value.filter(r => ids.includes(r.id))
    rows.value = rows.value.filter(r => !ids.includes(r.id))
    selection.value = []
    toast.add({ title: many ? `${ids.length} patients deleted` : 'Patient deleted', action: { label: 'Undo', onClick: () => (rows.value = [...rows.value, ...removed].sort((a, b) => a.id - b.id)) } })
  }
  const save = (close: () => void) => {
    close()
    toast.success(`${draft.value.name || 'Patient'} added`)
    draft.value = { name: '', phone: '', doctor: null }
  }
  const actions = (row: Patient) => [
    { label: 'Call', icon: 'lucide:phone', onSelect: () => toast.info(`Calling ${row.phone}`) },
    { label: 'Book a visit', icon: 'lucide:calendar-plus' },
    { label: 'Send SMS', icon: 'lucide:message-square' },
    { label: 'Delete', icon: 'lucide:trash-2', tone: 'negative' as const, separated: true, onSelect: () => removeMany([row.id]) },
  ]
  return { columns, rows, shown, tab, query, doctor, doctors, selection, loading, creating, opened, draft, tone, money, reload, removeMany, save, actions }
}

export const List: StoryObj = {
  parameters: note('A row opens the card on click, by Enter, or by the eye for those who do not guess that rows are clickable. Selection brings the bar of bulk actions.'),
  render: () => ({
    components: desk,
    setup: usePatients,
    template: `
      <DeskShell active="Patients">
        <template #header>
          <Input v-model="query" type="search" placeholder="Name or last digits of the phone" aria-label="Search patients" style="max-width: 24rem"><template #leading><Icon name="lucide:search" /></template></Input>
        </template>
        <PageTitle title="Patients" :lead="shown.length + ' of ' + rows.length">
          <Tooltip text="Reload"><Button square variant="outline" tone="neutral" aria-label="Reload" :loading="loading" @click="reload"><Icon name="lucide:refresh-cw" /></Button></Tooltip>
          <Button @click="creating = true"><template #leading><Icon name="lucide:user-plus" /></template>New patient</Button>
        </PageTitle>
        <div class="sb-row" style="justify-content: space-between">
          <SegmentedControl v-model="tab" size="sm" :options="[{ value: 'all', label: 'All' }, { value: 'waiting', label: 'Waiting' }, { value: 'debt', label: 'With debt' }]" label="Show" />
          <div style="width: 16rem"><Select v-model="doctor" :options="doctors" placeholder="Any doctor" clearable size="sm" aria-label="Doctor" /></div>
        </div>
        <div>
          <SelectionBar :count="selection.length" @clear="selection = []">
            <Button size="sm" variant="soft"><template #leading><Icon name="lucide:message-square" /></template>Send SMS</Button>
            <Button size="sm" variant="soft" tone="neutral"><template #leading><Icon name="lucide:download" /></template>Export</Button>
            <Button size="sm" variant="soft" tone="negative" @click="removeMany(selection)"><template #leading><Icon name="lucide:trash-2" /></template>Delete</Button>
          </SelectionBar>
          <DataTable v-model:selection="selection" :rows="shown" :columns="columns" row-key="id" selectable="multiple" :loading="loading" clickable sticky-header label="Patients" @row-click="row => (opened = row)">
            <template #cell-name="{ row }"><span class="sb-person"><Avatar :name="row.name" size="sm" /><span><span>{{ row.name }}</span><small>Next visit {{ row.visit.slice(5) }}</small></span></span></template>
            <template #cell-phone="{ row }"><span class="sb-num" dir="ltr">{{ row.phone }}</span></template>
            <template #cell-status="{ row }"><Badge :tone="tone(row.status)" dot>{{ row.status }}</Badge></template>
            <template #cell-debt="{ row, value }"><span class="sb-num" :class="{ 'sb-muted': !row.debt }">{{ row.debt ? value : '—' }}</span></template>
            <template #cell-actions="{ row }">
              <span class="sb-row" style="gap: 0; justify-content: end; flex-wrap: nowrap">
                <Tooltip text="Open"><Button square size="sm" variant="ghost" tone="neutral" :aria-label="'Open ' + row.name" @click="opened = row"><Icon name="lucide:eye" /></Button></Tooltip>
                <Menu :items="actions(row)" :label="'Actions for ' + row.name">
                  <template #trigger="{ props }"><Button v-bind="props" square size="sm" variant="ghost" tone="neutral" :aria-label="'Actions for ' + row.name"><Icon name="lucide:ellipsis-vertical" /></Button></template>
                </Menu>
              </span>
            </template>
            <template #empty>
              <EmptyState title="Nobody matches" description="Change the search or show all patients.">
                <template #icon><Icon name="lucide:search-x" /></template>
                <template #actions><Button size="sm" variant="outline" tone="neutral" @click="query = ''; tab = 'all'; doctor = null">Show all</Button></template>
              </EmptyState>
            </template>
          </DataTable>
        </div>
        <Pagination :page="1" :total="rows.length" :page-size="25" />

        <Dialog :open="opened !== null" position="end" size="md" :title="opened?.name" :description="opened?.phone" @update:open="v => !v && (opened = null)">
          <div v-if="opened" class="sb-stack">
            <div class="sb-row"><Badge :tone="tone(opened.status)" dot>{{ opened.status }}</Badge><span class="sb-muted">with {{ opened.doctor }}</span></div>
            <DescriptionList :columns="1" layout="inline" :items="[{ key: 'v', label: 'Next visit', value: opened.visit }, { key: 'd', label: 'Debt', value: opened.debt ? money(opened.debt) : 'None' }]" />
            <Alert v-if="opened.debt" tone="warning" title="Unpaid visits">Take the payment before the next visit.</Alert>
          </div>
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Close</Button><Button>Open the card</Button></template>
        </Dialog>

        <Dialog v-model:open="creating" position="end" title="New patient" description="A name and a phone are enough to book a visit." :dismissible="false">
          <form id="new-patient" class="sb-stack" @submit.prevent>
            <Field label="Full name" required><Input v-model="draft.name" autocomplete="off" /></Field>
            <Field label="Phone" hint="8 digits after +374" required><Input v-model="draft.phone" type="tel"><template #leading>+374</template></Input></Field>
            <Field label="Doctor" optional><Select v-model="draft.doctor" :options="doctors" searchable placeholder="Choose later" /></Field>
          </form>
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Cancel</Button><Button type="submit" form="new-patient" :disabled="!draft.name" @click="save(close)">Add patient</Button></template>
        </Dialog>
      </DeskShell>`,
  }),
}

export const Loading: StoryObj = {
  parameters: note('The first page loads under skeleton rows; a reload keeps the rows and dims them.'),
  render: () => ({
    components: desk,
    setup: () => ({ columns: columns.slice(0, 5) }),
    template: `
      <DeskShell active="Patients">
        <PageTitle title="Patients" />
        <DataTable :rows="[]" :columns="columns" row-key="id" loading :loading-rows="6" label="Patients" />
      </DeskShell>`,
  }),
}

export const FirstRun: StoryObj = {
  parameters: note('No patients yet: one clear way forward instead of an empty table.'),
  render: () => ({
    components: desk,
    setup: () => ({ columns: columns.slice(0, 5) }),
    template: `
      <DeskShell active="Patients">
        <PageTitle title="Patients" />
        <DataTable :rows="[]" :columns="columns" row-key="id" label="Patients">
          <template #empty>
            <EmptyState title="No patients yet" description="Add the first one by hand or bring the list from a spreadsheet.">
              <template #icon><Icon name="lucide:users" /></template>
              <template #actions><Button size="sm"><template #leading><Icon name="lucide:user-plus" /></template>Add a patient</Button><Button size="sm" variant="outline" tone="neutral"><template #leading><Icon name="lucide:file-up" /></template>Import</Button></template>
            </EmptyState>
          </template>
        </DataTable>
      </DeskShell>`,
  }),
}
