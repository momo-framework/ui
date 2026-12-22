import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { kit } from '../kit.ts'

const meta: Meta = { title: 'Theming/RTL and languages', tags: ['!autodocs'], parameters: { a11y: { test: 'todo' } } }
export default meta

export const Side: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ page: ref(2), on: ref(true), dirs: ['ltr', 'rtl'] }),
    template: `
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 1rem">
        <ThemeScope v-for="d in dirs" :key="d" :dir="d" class="sb-card sb-stack">
          <span class="sb-caption">{{ d.toUpperCase() }}</span>
          <Breadcrumbs :items="[{ label: 'Patients', href: '#' }, { label: 'Ani Petrosyan' }]" />
          <Field label="Phone"><Input type="tel" model-value="91 204 118"><template #leading>+374</template></Input></Field>
          <div class="sb-row"><Switch v-model="on" label="SMS" /><Tag removable>Penicillin</Tag></div>
          <DescriptionList :columns="1" layout="inline" :items="[{ key: 'p', label: 'Phone', value: '+374 91 204 118', ltr: true }, { key: 'e', label: 'Email', value: null }]" />
          <Pagination v-model:page="page" :total="132" />
        </ThemeScope>
      </div>`,
  }),
}
