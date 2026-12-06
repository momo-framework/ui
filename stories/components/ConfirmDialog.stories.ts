import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { ConfirmDialog, useConfirm, useToast } from '../../src/index.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Feedback/ConfirmDialog',
  component: ConfirmDialog,
  parameters: docs(`
Asks before an action that is hard to undo and waits for the answer:

\`\`\`ts
const confirm = useConfirm()
if (await confirm({ title: 'Delete Ani Petrosyan?', description: 'Visits and calls stay in reports.', confirmLabel: 'Delete', tone: 'negative' })) {
  await remove(patient)
}
\`\`\`

Put \`<ConfirmDialog />\` once into the layout. The question names the action and its object, the button repeats the verb. The focus starts on Cancel, so Enter pressed by habit deletes nothing; Escape answers no.
`),
}
export default meta

export const Playground: StoryObj = {
  render: () => ({
    components: kit,
    setup() {
      const confirm = useConfirm()
      const toast = useToast()
      const answer = ref<string>('')
      const remove = async () => {
        const yes = await confirm({ title: 'Delete Ani Petrosyan?', description: 'Visits and calls stay in reports. This cannot be undone.', confirmLabel: 'Delete patient', tone: 'negative' })
        answer.value = yes ? 'deleted' : 'kept'
        if (yes) {
          toast.add({ tone: 'positive', title: 'Patient deleted' })
        }
      }
      const move = async () => {
        answer.value = (await confirm({ title: 'Move the visit to 15:00?', description: 'The patient gets an SMS with the new time.', confirmLabel: 'Move visit' })) ? 'moved' : 'kept'
      }
      return { remove, move, answer }
    },
    template: `
      <div class="sb-stack-sm">
        <div class="sb-row"><Button tone="negative" variant="outline" @click="remove">Delete patient</Button><Button variant="soft" @click="move">Move visit</Button></div>
        <p class="sb-code">answer: {{ answer }}</p>
      </div>`,
  }),
}

export const LongQuestion: StoryObj = {
  parameters: { docs: { description: { story: 'A long description wraps inside the dialog; the title stays a short question with the object of the action.' } } },
  render: () => ({
    components: kit,
    setup() {
      const confirm = useConfirm()
      const answer = ref<string>('')
      const archive = async () => {
        answer.value = (await confirm({
          title: 'Archive 214 visits of 2024?',
          description: 'Archived visits leave the schedule and the search, stay in the reports of 2024 and can be restored one by one from the archive for 5 years. Patients do not get any message.',
          confirmLabel: 'Archive visits',
        }))
          ? 'archived'
          : 'kept'
      }
      return { archive, answer }
    },
    template: `
      <div class="sb-stack-sm">
        <div class="sb-row"><Button variant="outline" @click="archive">Archive last year</Button></div>
        <p class="sb-code">answer: {{ answer }}</p>
      </div>`,
  }),
}
