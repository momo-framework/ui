import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { TokenValue } from './tokens.ts'

const meta: Meta = { title: 'Foundations/Typography', tags: ['!autodocs'] }
export default meta

export const Scale: StoryObj = {
  render: () => ({
    components: { TokenValue },
    setup: () => ({ sizes: ['xxxl', 'xxl', 'xl', 'lg', 'md', 'sm', 'xs'] }),
    template: `
      <div class="sb-stack">
        <div v-for="s in sizes" :key="s" style="display:flex; flex-wrap: wrap; gap: 0 1rem; align-items: baseline">
          <span class="sb-code" style="width: 9rem">font-size-{{ s }} <TokenValue :name="'--m-font-size-' + s" /></span>
          <span :style="{ fontSize: 'var(--m-font-size-' + s + ')', lineHeight: 'var(--m-font-leading-tight)' }">Ani Petrosyan, visit at 10:30</span>
        </div>
      </div>`,
  }),
}

export const WeightsAndFamilies: StoryObj = {
  render: () => ({
    components: { TokenValue },
    template: `
      <div class="sb-stack sb-narrow">
        <div class="sb-stack-sm">
          <p class="sb-caption">font-sans <TokenValue name="--m-font-sans" /></p>
          <p style="margin:0; font-weight: var(--m-font-weight-regular)">Regular: The patient asked to move the visit.</p>
          <p style="margin:0; font-weight: var(--m-font-weight-medium)">Medium: Labels, buttons, the active tab.</p>
          <p style="margin:0; font-weight: var(--m-font-weight-strong)">Strong: Titles of panels and dialogs.</p>
        </div>
        <div class="sb-stack-sm">
          <p class="sb-caption">Armenian and Russian</p>
          <p style="margin:0">Պացիենտը խնդրեց տեղափոխել այցը կեսօրից հետո։</p>
          <p style="margin:0">Пациент попросил перенести визит на вторую половину дня.</p>
        </div>
        <div class="sb-stack-sm">
          <p class="sb-caption">font-mono <TokenValue name="--m-font-mono" />: only what is copied character by character</p>
          <code style="font-family: var(--m-font-mono)">pat_01J9ZK4T7Q  ·  sk_live_51H8  ·  INV-2026-0042</code>
        </div>
        <div class="sb-stack-sm">
          <p class="sb-caption">Tabular figures in tables and badges: columns of sums line up</p>
          <div style="display:grid; justify-items:end; font-variant-numeric: tabular-nums; width: 8rem">
            <span>1,111.00</span><span>30,000.00</span><span>4,500.50</span>
          </div>
        </div>
      </div>`,
  }),
}
