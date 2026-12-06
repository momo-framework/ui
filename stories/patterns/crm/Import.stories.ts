import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Import',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const sample = [
  { id: 1, a: 'Petrosyan Ani', b: '091204118', c: '14.03.1991', d: 'instagram' },
  { id: 2, a: 'Sargsyan Lilit', b: '077551902', c: '', d: 'friend' },
  { id: 3, a: 'Avetisyan Narek', b: '99318440', c: '02.07.2015', d: '' },
  { id: 4, a: 'Karapetyan Mariam', b: '+37493702615', c: '30.11.1985', d: 'google' },
]

const fields = [
  { value: 'name', label: 'Full name' },
  { value: 'phone', label: 'Phone' },
  { value: 'birth', label: 'Date of birth' },
  { value: 'source', label: 'Came from' },
  { value: 'skip', label: 'Do not import' },
]

export const Wizard: StoryObj = {
  parameters: note('Bring patients from a spreadsheet in four steps. Columns are guessed and can be corrected; problems show before anything is written.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const step = ref(0)
      const file = ref<string | null>(null)
      const over = ref(false)
      const mapping = ref<Record<string, string>>({ a: 'name', b: 'phone', c: 'birth', d: 'source' })
      const progress = ref(0)
      let timer: ReturnType<typeof setInterval> | undefined
      onBeforeUnmount(() => clearInterval(timer))
      const problems = computed(() => sample.filter(r => r.b.replace(/\D/g, '').length < 8).length)
      const choose = () => {
        file.value = 'patients-2026.xlsx'
        step.value = 1
      }
      const run = () => {
        step.value = 3
        progress.value = 0
        timer = setInterval(() => {
          progress.value = Math.min(progress.value + 20, 100)
          if (progress.value === 100) {
            clearInterval(timer)
            toast.success('412 patients imported')
          }
        }, 300)
      }
      return {
        step,
        file,
        over,
        mapping,
        progress,
        problems,
        choose,
        run,
        fields,
        sample,
        steps: [{ title: 'File', description: 'xlsx or csv' }, { title: 'Columns' }, { title: 'Check' }, { title: 'Import' }],
        columns: ['a', 'b', 'c', 'd'].map(key => ({ key, label: `Column ${key.toUpperCase()}` })),
      }
    },
    template: `
      <DeskShell active="Patients">
        <PageTitle title="Import patients" lead="From Excel, Google Sheets or another CRM" />
        <Stepper v-model="step" :steps="steps" label="Import" />
        <Panel v-if="step === 0" title="Choose a file" :level="2">
          <div class="sb-drop" :data-over="over || undefined" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="over = false; choose()">
            <Icon name="lucide:file-spreadsheet" style="font-size: 2rem" />
            <strong>Drop the file here</strong>
            <span>xlsx or csv up to 10 MB, the first row has the names of the columns</span>
            <Button variant="outline" tone="neutral" @click="choose">Choose a file</Button>
          </div>
        </Panel>
        <Panel v-else-if="step === 1" title="Match the columns" :description="file + ' · 412 rows'" :level="2">
          <div class="sb-stack">
            <div v-for="column in columns" :key="column.key" class="sb-row" style="flex-wrap: nowrap">
              <span style="width: 10rem"><strong>{{ column.label }}</strong><br><small class="sb-muted">{{ sample[0][column.key] || 'empty' }}</small></span>
              <Icon name="lucide:arrow-right" />
              <div style="flex: 1; max-width: 18rem"><Select v-model="mapping[column.key]" :options="fields" :aria-label="'Field for ' + column.label" /></div>
            </div>
          </div>
          <template #footer><Button variant="ghost" tone="neutral" @click="step = 0">Back</Button><Button @click="step = 2">Check the rows</Button></template>
        </Panel>
        <div v-else-if="step === 2" class="sb-stack">
          <Alert v-if="problems" tone="warning" :title="problems + ' phone looks too short'">The row stays without a phone; fix it later in the card.</Alert>
          <DataTable :rows="sample" :columns="columns" row-key="id" label="First rows of the file" />
          <div class="sb-row" style="justify-content: end"><Button variant="ghost" tone="neutral" @click="step = 1">Back</Button><Button @click="run">Import 412 patients</Button></div>
        </div>
        <Panel v-else title="Importing" :level="2">
          <div class="sb-stack">
            <Progress :value="progress" label="Patients written" show-value />
            <Alert v-if="progress === 100" tone="positive" title="Done">411 patients added, 1 merged with an existing card by the phone.</Alert>
          </div>
          <template #footer><Button :disabled="progress < 100">Open the patients</Button></template>
        </Panel>
      </DeskShell>`,
  }),
}
