import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { ref } from 'vue'
import { Combobox } from '../../src/index.ts'
import { patients } from '../data.ts'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Forms/Combobox',
  component: Combobox as unknown as ConcreteComponent,
  args: { debounce: 200, minLength: 1, keepQuery: true, size: 'md', placeholder: 'Name or last digits' },
  parameters: docs(`
A field that suggests as you type: a patient by name or the last digits of a phone. The app answers \`search\` with \`options\`, from the server or its own list; the kit only waits for a pause in typing, so a fast typist sends one request. Show \`loading\` while the answer is on its way.
`),
}
export default meta

export const Playground: StoryObj = {
  render: args => ({
    components: kit,
    setup() {
      const all = patients.map(p => ({ value: p.id, label: p.name, description: p.phone }))
      const found = ref(all)
      const busy = ref(false)
      const search = (q: string) => {
        busy.value = true
        setTimeout(() => {
          const s = q.toLowerCase()
          found.value = all.filter(o => o.label.toLowerCase().includes(s) || o.description.replace(/\D/g, '').endsWith(s))
          busy.value = false
        }, 400)
      }
      return { args, found, busy, search, value: ref(null), query: ref('') }
    },
    template: `
      <div class="sb-form">
        <Field label="Patient" hint="Try “ani” or “118”"><Combobox v-bind="args" v-model="value" v-model:query="query" :options="found" :loading="busy" @search="search" /></Field>
        <p class="sb-code">value: {{ value }}</p>
      </div>`,
  }),
}

export const States: StoryObj = {
  parameters: {
    docs: { description: { story: 'An error from the Field, a disabled field and a field with its own icon at the start.' } },
    a11y: { config: { rules: [{ id: 'color-contrast', selector: '*:not([data-disabled] *)' }] } },
  },
  render: () => ({
    components: kit,
    setup: () => ({ none: [], value: ref(null) }),
    template: `
      <div class="sb-form">
        <Field label="Patient" error="Pick a patient from the list" required><Combobox v-model="value" :options="none" placeholder="Name or last digits" /></Field>
        <Field label="Doctor" disabled><Combobox v-model="value" :options="none" placeholder="Pick a time first" /></Field>
        <Field label="Clinic"><Combobox v-model="value" :options="none" placeholder="City or street"><template #leading><Icon name="lucide:map-pin" /></template></Combobox></Field>
      </div>`,
  }),
}
