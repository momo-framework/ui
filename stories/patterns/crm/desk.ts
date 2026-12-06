import { computed, defineComponent } from 'vue'
import { kit } from '../../kit.ts'
import { icon } from '../../nav.ts'

const SECTIONS = [
  { items: [
    { label: 'Overview', icon: icon('layout-grid') },
    { label: 'Schedule', icon: icon('calendar') },
    { label: 'Patients', icon: icon('users'), badge: 3 },
    { label: 'Calls', icon: icon('phone'), badge: 2 },
    { label: 'Messages', icon: icon('message-square'), badge: 5 },
    { label: 'Invoices', icon: icon('receipt') },
  ] },
  { title: 'Clinic', items: [
    { label: 'Team', icon: icon('user-cog') },
    { label: 'Activity', icon: icon('history') },
    { label: 'Settings', icon: icon('settings') },
  ] },
]

export const DeskShell = defineComponent({
  name: 'DeskShell',
  components: kit,
  props: { active: { type: String, required: true } },
  setup(props) {
    const groups = computed(() => SECTIONS.map(group => ({ ...group, items: group.items.map(item => ({ ...item, active: item.label === props.active })) })))
    return { groups }
  },
  template: `
    <AppShell>
      <template #brand><span class="sb-brand"><span class="sb-brand__mark" aria-hidden="true">M</span>Momo Desk</span></template>
      <template #sidebar><NavList v-for="group in groups" :key="group.title ?? 'main'" :title="group.title" :items="group.items" /></template>
      <template #header><slot name="header" /></template>
      <div class="sb-page"><slot /></div>
    </AppShell>`,
})

export const PageTitle = defineComponent({
  name: 'PageTitle',
  props: { title: { type: String, required: true }, lead: { type: String, default: undefined } },
  template: `
    <div class="sb-page-title">
      <div>
        <h1>{{ title }}</h1>
        <p v-if="lead">{{ lead }}</p>
      </div>
      <div class="sb-row"><slot /></div>
    </div>`,
})

export const desk = { ...kit, DeskShell, PageTitle }

export const money = (amount: number) => `${amount.toLocaleString('en')} AMD`
