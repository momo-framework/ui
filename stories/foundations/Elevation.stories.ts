import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { kit } from '../kit.ts'
import { TokenValue } from './tokens.ts'

const meta: Meta = { title: 'Foundations/Elevation and motion', tags: ['!autodocs'] }
export default meta

export const Elevation: StoryObj = {
  render: () => ({
    components: { TokenValue },
    setup: () => ({ levels: ['raised', 'overlay', 'floating'] }),
    template: `
      <div class="sb-row" style="gap: 2rem; align-items: stretch">
        <div v-for="l in levels" :key="l" class="sb-stack-sm" :style="{ width: '13rem', padding: '1.25rem', borderRadius: 'var(--m-radius-surface)', background: 'var(--m-surface-base)', boxShadow: 'var(--m-shadow-' + l + ')' }">
          <strong>{{ l }}</strong>
          <span class="sb-code">shadow-{{ l }}</span>
          <TokenValue :name="'--m-shadow-' + l" />
        </div>
      </div>`,
  }),
}

export const Motion: StoryObj = {
  render: () => ({
    components: { ...kit, TokenValue },
    setup: () => ({ on: ref(false), speeds: ['fast', 'normal', 'slow'] }),
    template: `
      <div class="sb-stack" style="max-width: 32rem">
        <Button variant="outline" tone="neutral" @click="on = !on">Play</Button>
        <div v-for="s in speeds" :key="s" class="sb-stack-sm">
          <span class="sb-code">motion-{{ s }} <TokenValue :name="'--m-motion-' + s" /></span>
          <div style="height: 1.5rem; background: var(--m-surface-sunken); border-radius: var(--m-radius-full)">
            <span :style="{ display: 'block', width: '1.5rem', height: '1.5rem', borderRadius: '50%', background: 'var(--m-primary-solid)', translate: on ? 'calc(32rem - 1.5rem) 0' : '0 0', transition: 'translate var(--m-motion-' + s + ') var(--m-motion-easing)' }" />
          </div>
        </div>
      </div>`,
  }),
}
