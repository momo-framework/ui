import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { aura, carbon, material } from '@momo-framework/themes'
import { useTheme } from '../../src/index.ts'
import { kit } from '../kit.ts'

const meta: Meta = { title: 'Theming/useTheme at runtime', tags: ['!autodocs'] }
export default meta

export const Switcher: StoryObj = {
  render: () => ({
    components: kit,
    setup() {
      const theme = useTheme()
      return { theme, material, aura, carbon }
    },
    template: `
      <div class="sb-stack sb-narrow">
        <div class="sb-row"><span class="sb-caption" style="width: 6rem">Preset</span><Button size="sm" variant="outline" tone="neutral" @click="theme.use(material)">material</Button><Button size="sm" variant="outline" tone="neutral" @click="theme.use(aura)">aura</Button><Button size="sm" variant="outline" tone="neutral" @click="theme.use(carbon)">carbon</Button></div>
        <div class="sb-row"><span class="sb-caption" style="width: 6rem">Primary</span><Button size="sm" variant="outline" tone="neutral" @click="theme.set({ primary: 'teal' })">teal</Button><Button size="sm" variant="outline" tone="neutral" @click="theme.set({ primary: 'rose' })">rose</Button><Button size="sm" variant="outline" tone="neutral" @click="theme.set({ primary: '#7c3aed' })">#7c3aed</Button></div>
        <div class="sb-row"><span class="sb-caption" style="width: 6rem">Density</span><Button size="sm" variant="outline" tone="neutral" @click="theme.set({ density: 'compact' })">compact</Button><Button size="sm" variant="outline" tone="neutral" @click="theme.set({ density: 'spacious' })">spacious</Button></div>
        <div class="sb-row"><span class="sb-caption" style="width: 6rem">Tokens</span><Button size="sm" variant="outline" tone="neutral" @click="theme.update({ semantic: { radius: { surface: '24px' } } })">radius 24 px</Button></div>
        <Panel title="Preview" description="Everything on the page follows"><div class="sb-row"><Button>Save</Button><Input placeholder="Phone" aria-label="Phone" style="max-width: 14rem" /><Switch :model-value="true" label="SMS" /></div></Panel>
        <p class="sb-code">state: {{ theme.state.value }}</p>
      </div>`,
  }),
}
