import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { kit } from '../kit.ts'
import { TokenValue } from './tokens.ts'

const meta: Meta = { title: 'Foundations/Spacing and size', tags: ['!autodocs'] }
export default meta

export const Space: StoryObj = {
  render: () => ({
    components: { TokenValue },
    setup: () => ({ steps: ['xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] }),
    template: `
      <div class="sb-stack-sm" style="max-width: 32rem">
        <div v-for="s in steps" :key="s" style="display:grid; grid-template-columns: 9rem 1fr; gap: 1rem; align-items: center">
          <span class="sb-code">space-{{ s }} <TokenValue :name="'--m-space-' + s" /></span>
          <span class="sb-scale-bar" :style="{ width: 'var(--m-space-' + s + ')' }" />
        </div>
      </div>`,
  }),
}

export const ControlHeights: StoryObj = {
  render: () => ({
    components: { ...kit, TokenValue },
    setup: () => ({ sizes: ['sm', 'md', 'lg'], doctors: [{ value: 'a', label: 'Dr. Hakobyan' }] }),
    template: `
      <div class="sb-stack">
        <div v-for="s in sizes" :key="s" class="sb-stack-sm">
          <span class="sb-code">control-height-{{ s }} <TokenValue :name="'--m-control-height-' + s" /></span>
          <div style="display:grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; gap: .5rem; max-width: 36rem; align-items: center">
            <Input :size="s" placeholder="Phone" aria-label="Phone" />
            <Select :size="s" :options="doctors" model-value="a" aria-label="Doctor" />
            <Button :size="s">Book</Button>
          </div>
        </div>
      </div>`,
  }),
}

export const Radii: StoryObj = {
  render: () => ({
    components: { TokenValue },
    setup: () => ({ radii: ['sm', 'control', 'surface', 'full'] }),
    template: `
      <div class="sb-row" style="gap: 1.5rem">
        <div v-for="r in radii" :key="r" class="sb-stack-sm" style="justify-items: center">
          <span :style="{ width: '5rem', height: '5rem', background: 'var(--m-surface-base)', border: '1px solid var(--m-border-default)', borderRadius: 'var(--m-radius-' + r + ')' }" />
          <span class="sb-code">radius-{{ r }}</span>
          <TokenValue :name="'--m-radius-' + r" />
        </div>
      </div>`,
  }),
}
