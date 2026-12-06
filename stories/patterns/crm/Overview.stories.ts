import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Overview',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

export const Today: StoryObj = {
  parameters: note('The first screen of the day: what changed since yesterday, who comes next, who waits for a call. Numbers say which way is good.'),
  render: () => ({
    components: desk,
    setup: () => ({
      period: ref('today'),
      next: [
        { id: 1, time: '10:30', name: 'Ani Petrosyan', what: 'Filling · Dr. Hakobyan', state: 'In the chair', tone: 'info' },
        { id: 2, time: '11:15', name: 'Lilit Sargsyan', what: 'Cleaning · Dr. Grigoryan', state: 'Arrived', tone: 'positive' },
        { id: 3, time: '12:00', name: 'Narek Avetisyan', what: 'X-ray · Dr. Hakobyan', state: 'Not confirmed', tone: 'warning' },
        { id: 4, time: '12:45', name: 'Mariam Karapetyan', what: 'Consultation · Dr. Martirosyan', state: 'Confirmed', tone: 'neutral' },
      ],
      callbacks: [
        { id: 1, who: 'Narek Avetisyan', waits: '2 h 40 min' },
        { id: 2, who: '+374 77 330 019', waits: '1 h 47 min' },
      ],
      doctors: [
        { name: 'Dr. Hakobyan', load: 92 },
        { name: 'Dr. Grigoryan', load: 64 },
        { name: 'Dr. Martirosyan', load: 38 },
      ],
    }),
    template: `
      <DeskShell active="Overview">
        <PageTitle title="Good morning, Lilit" lead="Thursday, 6 November · 23 visits, 2 calls to return">
          <SegmentedControl v-model="period" size="sm" label="Period" :options="[{ value: 'today', label: 'Today' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]" />
        </PageTitle>
        <div class="sb-kpis">
          <Card><Stat label="Visits" value="23" :delta="0.15" delta-label="vs last Thursday" /></Card>
          <Card><Stat label="Revenue" value="412,000" :delta="0.08" hint="AMD" /></Card>
          <Card><Stat label="Missed calls" value="4" :delta="0.33" invert delta-label="vs last Thursday" /></Card>
          <Card><Stat label="No-shows" value="1" :delta="-0.5" invert /></Card>
        </div>
        <div class="sb-columns">
          <Panel title="Next in the chair" :level="2">
            <template #actions><Button size="sm" variant="ghost" tone="neutral">Whole schedule<template #trailing><Icon name="lucide:arrow-right" /></template></Button></template>
            <ul class="sb-lines">
              <li v-for="item in next" :key="item.id">
                <span class="sb-num" style="width: 3rem; font-weight: var(--m-font-weight-medium)">{{ item.time }}</span>
                <Avatar :name="item.name" size="sm" />
                <span class="sb-lines__grow"><span>{{ item.name }}</span><small>{{ item.what }}</small></span>
                <Badge :tone="item.tone" dot>{{ item.state }}</Badge>
              </li>
            </ul>
          </Panel>
          <div class="sb-stack">
            <Panel title="Call back" :level="2">
              <ul class="sb-lines">
                <li v-for="c in callbacks" :key="c.id">
                  <Icon name="lucide:phone-missed" style="color: var(--m-negative-text)" />
                  <span class="sb-lines__grow"><span>{{ c.who }}</span><small>waits {{ c.waits }}</small></span>
                  <Button square size="sm" variant="soft" :aria-label="'Call back ' + c.who"><Icon name="lucide:phone-outgoing" /></Button>
                </li>
              </ul>
            </Panel>
            <Panel title="Load of the doctors" :level="2">
              <div class="sb-stack-sm">
                <Progress v-for="d in doctors" :key="d.name" :value="d.load" :label="d.name" show-value :tone="d.load > 90 ? 'warning' : 'primary'" size="sm" />
              </div>
            </Panel>
          </div>
        </div>
      </DeskShell>`,
  }),
}
