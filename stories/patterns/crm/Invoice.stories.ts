import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk, money } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Invoice',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const catalog = [
  { value: 'filling', label: 'Filling, two surfaces', description: '28,000 AMD', price: 28000 },
  { value: 'cleaning', label: 'Cleaning', description: '15,000 AMD', price: 15000 },
  { value: 'xray', label: 'X-ray', description: '6,000 AMD', price: 6000 },
  { value: 'consultation', label: 'Consultation', description: '8,000 AMD', price: 8000 },
]

export const NewInvoice: StoryObj = {
  parameters: note('Services with a quantity and a discount, totals that follow every change, and the way of payment. Sums keep tabular figures and stay right.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const lines = ref([
        { id: 1, service: 'filling', quantity: 1, price: 28000 },
        { id: 2, service: 'xray', quantity: 2, price: 6000 },
      ])
      const discount = ref(10)
      const method = ref('card')
      const busy = ref(false)
      const subtotal = computed(() => lines.value.reduce((sum, l) => sum + l.quantity * l.price, 0))
      const off = computed(() => Math.round(subtotal.value * discount.value / 100))
      const add = () => lines.value.push({ id: Date.now(), service: 'consultation', quantity: 1, price: 8000 })
      const pick = (line: { service: string, price: number }, value: string) => {
        line.service = value
        line.price = catalog.find(c => c.value === value)?.price ?? 0
      }
      const take = () => {
        busy.value = true
        setTimeout(() => {
          busy.value = false
          toast.success(`${money(subtotal.value - off.value)} received`)
        }, 900)
      }
      return { catalog, lines, discount, method, busy, subtotal, off, add, pick, take, money }
    },
    template: `
      <DeskShell active="Invoices">
        <Breadcrumbs :items="[{ label: 'Invoices', href: '#' }, { label: 'New' }]" />
        <PageTitle title="Invoice for Ani Petrosyan" lead="Visit of 6 November with Dr. Hakobyan" />
        <div class="sb-columns">
          <Panel title="Services" :level="2">
            <div class="sb-stack">
              <div v-for="(line, index) in lines" :key="line.id" class="sb-row" style="flex-wrap: nowrap; align-items: end">
                <Field :label="index === 0 ? 'Service' : undefined" style="flex: 1"><Select :model-value="line.service" :options="catalog" searchable :aria-label="'Service ' + (index + 1)" @update:model-value="v => pick(line, v)" /></Field>
                <Field :label="index === 0 ? 'Quantity' : undefined" style="width: 8rem"><NumberInput v-model="line.quantity" :min="1" :max="32" :aria-label="'Quantity ' + (index + 1)" /></Field>
                <span class="sb-num" style="width: 8rem; padding-block-end: .5rem; text-align: end">{{ money(line.quantity * line.price) }}</span>
                <Button square variant="ghost" tone="negative" :aria-label="'Remove service ' + (index + 1)" :disabled="lines.length === 1" @click="lines.splice(index, 1)"><Icon name="lucide:x" /></Button>
              </div>
              <div><Button size="sm" variant="soft" tone="neutral" @click="add"><template #leading><Icon name="lucide:plus" /></template>Add a service</Button></div>
              <Divider />
              <Field label="Discount" hint="Up to 30% without the approval of the manager"><Slider v-model="discount" :min="0" :max="30" :step="5" :marks="[0, 10, 20, 30]" show-value :format="{ style: 'unit', unit: 'percent' }" /></Field>
            </div>
          </Panel>
          <Panel title="Payment" :level="2">
            <div class="sb-stack">
              <dl class="sb-totals">
                <dt>Services</dt><dd>{{ money(subtotal) }}</dd>
                <dt>Discount {{ discount }}%</dt><dd>−{{ money(off) }}</dd>
                <dt class="sb-total">To pay</dt><dd class="sb-total">{{ money(subtotal - off) }}</dd>
              </dl>
              <Divider />
              <RadioGroup v-model="method" label="Way of payment" :options="[{ value: 'card', label: 'Card' }, { value: 'cash', label: 'Cash' }, { value: 'transfer', label: 'Bank transfer', description: 'The invoice goes by email' }]" />
            </div>
            <template #footer><Button variant="ghost" tone="neutral">Save as draft</Button><Button :loading="busy" @click="take">Take {{ money(subtotal - off) }}</Button></template>
          </Panel>
        </div>
      </DeskShell>`,
  }),
}
