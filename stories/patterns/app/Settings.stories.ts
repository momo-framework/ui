import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useConfirm, useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk } from '../crm/desk.ts'

const meta: Meta = {
  title: 'Patterns/App/Settings',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const sections = [
  { value: 'clinic', label: 'Clinic', icon: 'lucide:building-2' },
  { value: 'reminders', label: 'Reminders', icon: 'lucide:bell-ring' },
  { value: 'telephony', label: 'Telephony', icon: 'lucide:phone' },
  { value: 'danger', label: 'Delete the clinic', icon: 'lucide:triangle-alert' },
]

export const Clinic: StoryObj = {
  parameters: note('Sections on the side, one form at a time. Save is enabled only when something changed; a dangerous action waits behind a confirmation.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const confirm = useConfirm()
      const section = ref('reminders')
      const saved = ref({ on: true, when: 'day', channel: ['sms'], sender: 'SMILEDENT', text: 'Dear {name}, your visit to {doctor} is on {date} at {time}.' })
      const form = ref({ ...saved.value, channel: [...saved.value.channel] })
      const busy = ref(false)
      const dirty = computed(() => JSON.stringify(form.value) !== JSON.stringify(saved.value))
      const save = () => {
        busy.value = true
        setTimeout(() => {
          busy.value = false
          saved.value = { ...form.value, channel: [...form.value.channel] }
          toast.success('Settings saved')
        }, 700)
      }
      const reset = () => (form.value = { ...saved.value, channel: [...saved.value.channel] })
      const remove = async () => {
        await confirm({ title: 'Delete Smile Dental?', description: 'Patients, visits and calls go away for good after 30 days.', confirmLabel: 'Delete the clinic', tone: 'negative' })
      }
      return {
        section,
        sections: computed(() => sections.map(s => ({ label: s.label, icon: s.icon, active: s.value === section.value, onSelect: () => (section.value = s.value) }))),
        form,
        busy,
        dirty,
        save,
        reset,
        remove,
        line: ref('+374 10 55 22 11'),
      }
    },
    template: `
      <DeskShell active="Settings">
        <PageTitle title="Settings" />
        <Split aside-width="14rem">
          <template #aside><NavList :items="sections" /></template>
          <Panel v-if="section === 'reminders'" title="Visit reminders" description="Patients get them before every visit" :level="2">
            <div class="sb-stack">
              <Switch v-model="form.on" label="Send reminders" />
              <Field label="When" :disabled="!form.on"><SegmentedControl v-model="form.when" :disabled="!form.on" :options="[{ value: 'hour', label: '1 hour before' }, { value: 'day', label: '1 day before' }, { value: 'both', label: 'Both' }]" /></Field>
              <Field label="Channels" hint="SMS reaches everybody, email only those who gave one" :disabled="!form.on">
                <div class="sb-row" style="gap: 1.25rem"><Checkbox v-model="form.channel" value="sms" label="SMS" :disabled="!form.on" /><Checkbox v-model="form.channel" value="email" label="Email" :disabled="!form.on" /></div>
              </Field>
              <Field label="Sender name" hint="Up to 11 Latin letters, approved by the operator" :error="form.sender.length > 11 ? 'The name has ' + form.sender.length + ' letters, the operator accepts 11' : null" :disabled="!form.on"><Input v-model="form.sender" /></Field>
              <Field label="Text" hint="{name}, {doctor}, {date} and {time} are filled for each patient" :disabled="!form.on"><Textarea v-model="form.text" autosize /></Field>
            </div>
            <template #footer><Button variant="ghost" tone="neutral" :disabled="!dirty" @click="reset">Reset</Button><Button :loading="busy" :disabled="!dirty" @click="save">Save</Button></template>
          </Panel>
          <Panel v-else-if="section === 'clinic'" title="Clinic" description="Shown to patients in reminders and on invoices" :level="2">
            <div class="sb-stack">
              <Field label="Name" required><Input model-value="Smile Dental" /></Field>
              <Field label="Address"><Input model-value="12 Abovyan Street, Yerevan" /></Field>
              <div class="sb-row" style="flex-wrap: nowrap"><Field label="Opens"><Input type="time" model-value="09:00" /></Field><Field label="Closes"><Input type="time" model-value="20:00" /></Field></div>
            </div>
            <template #footer><Button>Save</Button></template>
          </Panel>
          <Panel v-else-if="section === 'telephony'" title="Telephony" description="Calls of this line open the card of the patient" :level="2">
            <div class="sb-stack">
              <Alert tone="positive" title="Connected">Line {{ line }} answers since 3 March.</Alert>
              <DescriptionList :items="[{ key: 'p', label: 'Provider', value: 'Ucom SIP' }, { key: 'l', label: 'Line', value: line, ltr: true }, { key: 'a', label: 'Operators', value: '3 of 5' }]" />
            </div>
            <template #footer><Button variant="outline" tone="neutral">Test call</Button><Button variant="soft" tone="negative">Disconnect</Button></template>
          </Panel>
          <Panel v-else title="Delete the clinic" :level="2">
            <div class="sb-stack">
              <Alert tone="negative" title="This cannot be undone after 30 days">The team loses access at once; the owner can restore the clinic within 30 days.</Alert>
              <div><Button tone="negative" @click="remove">Delete Smile Dental</Button></div>
            </div>
          </Panel>
        </Split>
      </DeskShell>`,
  }),
}
