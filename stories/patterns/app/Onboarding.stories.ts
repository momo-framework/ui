import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { note } from '../../kit.ts'
import { desk } from '../crm/desk.ts'

const meta: Meta = {
  title: 'Patterns/App/Onboarding',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

export const Checklist: StoryObj = {
  parameters: note('The first week of a clinic: five steps with the progress, each opens where the work is. Done steps stay visible and struck out.'),
  render: () => ({
    components: desk,
    setup() {
      const steps = ref([
        { id: 1, icon: 'lucide:building-2', title: 'Fill in the clinic', text: 'Name, address and working hours for the reminders', done: true },
        { id: 2, icon: 'lucide:users', title: 'Invite the team', text: 'Doctors see their schedule, the reception books visits', done: true },
        { id: 3, icon: 'lucide:stethoscope', title: 'Add services and prices', text: 'They fill the invoices', done: false },
        { id: 4, icon: 'lucide:phone', title: 'Connect the phone line', text: 'Calls open the card of the patient', done: false },
        { id: 5, icon: 'lucide:file-up', title: 'Bring the patients', text: 'From Excel or the old CRM', done: false },
      ])
      const done = computed(() => steps.value.filter(s => s.done).length)
      return { steps, done, hidden: ref(false) }
    },
    template: `
      <DeskShell active="Overview">
        <PageTitle title="Welcome to Momo Desk" lead="Five steps and the clinic works here" />
        <Panel v-if="!hidden" :title="done + ' of ' + steps.length + ' done'" :level="2" style="max-width: 44rem">
          <template #actions><Button size="sm" variant="ghost" tone="neutral" @click="hidden = true">Hide</Button></template>
          <div class="sb-stack-sm">
            <Progress :value="done / steps.length * 100" size="sm" :label="'Setup ' + Math.round(done / steps.length * 100) + '%'" />
            <ol class="sb-lines" style="margin-top: .5rem">
              <li v-for="step in steps" :key="step.id" class="sb-check" :data-done="step.done || undefined">
                <span class="sb-check__mark"><Icon :name="step.done ? 'lucide:check' : step.icon" /></span>
                <span><strong>{{ step.title }}</strong><small>{{ step.text }}</small></span>
                <Button v-if="!step.done" size="sm" variant="soft" @click="step.done = true">Start</Button>
                <span v-else class="sb-muted" style="font-size: var(--m-font-size-sm)">Done</span>
              </li>
            </ol>
          </div>
        </Panel>
        <Alert v-else tone="info" title="The checklist is hidden" dismissible @dismiss="hidden = false">Bring it back from the menu of the profile.</Alert>
      </DeskShell>`,
  }),
}
