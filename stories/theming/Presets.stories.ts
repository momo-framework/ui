import { presets } from '@momo-framework/themes'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { kit } from '../kit.ts'

const meta: Meta = { title: 'Theming/Presets side by side', tags: ['!autodocs'], parameters: { fonts: 'all' } }
export default meta

export const AllPresets: StoryObj = {
  render: () => ({
    components: kit,
    setup: () => ({ presets: Object.values(presets), on: ref(true), view: ref('week'), kind: ref('first') }),
    template: `
      <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr)); gap: 1rem">
        <ThemeScope v-for="p in presets" :key="p.name" :preset="p" style="padding: 1.25rem; background: var(--m-surface-canvas); border: 1px solid var(--m-border-subtle); border-radius: var(--m-radius-surface); font-family: var(--m-font-sans); color: var(--m-text-default)">
          <div class="sb-stack">
            <strong style="font-size: var(--m-font-size-lg)">{{ p.name }}</strong>
            <Field label="Phone" hint="8 digits after +374"><Input placeholder="91 204 118"><template #leading>+374</template></Input></Field>
            <div class="sb-row"><Button>Save</Button><Button variant="outline" tone="neutral">Cancel</Button><Button variant="ghost">More</Button></div>
            <SegmentedControl v-model="view" size="sm" label="View" :options="[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]" />
            <div class="sb-row" style="gap: 1rem"><Switch v-model="on" label="SMS" /><Checkbox :model-value="true" label="Agreed" /><Badge tone="positive" dot>Confirmed</Badge></div>
            <Tabs :model-value="'a'" :items="[{ value: 'a', label: 'Card' }, { value: 'b', label: 'Visits', count: 3 }]" label="Tabs" />
          </div>
        </ThemeScope>
      </div>`,
  }),
}
