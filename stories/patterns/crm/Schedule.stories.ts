import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Schedule',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const columns = ['Dr. Hakobyan', 'Dr. Grigoryan', 'Dr. Martirosyan']
const times = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30']

const booked: Record<string, { name: string, what: string, tone: string }> = {
  'Dr. Hakobyan 09:00': { name: 'Gor Vardanyan', what: 'Check-up', tone: 'positive' },
  'Dr. Hakobyan 10:30': { name: 'Ani Petrosyan', what: 'Filling', tone: 'info' },
  'Dr. Hakobyan 11:00': { name: 'Ani Petrosyan', what: 'Filling, continued', tone: 'info' },
  'Dr. Hakobyan 12:00': { name: 'Narek Avetisyan', what: 'X-ray · not confirmed', tone: 'warning' },
  'Dr. Grigoryan 09:30': { name: 'Davit Harutyunyan', what: 'Braces', tone: 'primary' },
  'Dr. Grigoryan 11:30': { name: 'Lilit Sargsyan', what: 'Cleaning', tone: 'positive' },
  'Dr. Martirosyan 10:00': { name: 'Mariam Karapetyan', what: 'Consultation', tone: 'primary' },
  'Dr. Martirosyan 13:00': { name: 'Sona Mkrtchyan', what: 'Ultrasound', tone: 'primary' },
}

export const Day: StoryObj = {
  parameters: note('Doctors in columns, half hours in rows. A free slot is a button that books it; a visit opens its details. The colour repeats the word of the status.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const day = ref(6)
      const booking = ref<{ doctor: string, time: string } | null>(null)
      const label = computed(() => `${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][(day.value + 2) % 7]}, ${day.value} November`)
      return {
        columns,
        times,
        booked,
        day,
        label,
        booking,
        patient: ref<string | null>(null),
        options: [{ value: 'ani', label: 'Ani Petrosyan' }, { value: 'gor', label: 'Gor Vardanyan' }, { value: 'sona', label: 'Sona Mkrtchyan' }],
        book: (close: () => void) => {
          close()
          toast.success('Visit booked')
        },
      }
    },
    template: `
      <DeskShell active="Schedule">
        <PageTitle title="Schedule" :lead="label">
          <ButtonGroup>
            <Button variant="outline" tone="neutral" square aria-label="Previous day" @click="day--"><Icon name="lucide:chevron-left" /></Button>
            <Button variant="outline" tone="neutral" @click="day = 6">Today</Button>
            <Button variant="outline" tone="neutral" square aria-label="Next day" @click="day++"><Icon name="lucide:chevron-right" /></Button>
          </ButtonGroup>
          <Button><template #leading><Icon name="lucide:calendar-plus" /></template>New visit</Button>
        </PageTitle>
        <div class="sb-schedule" role="table" :aria-label="'Schedule for ' + label" :style="{ '--cols': columns.length }">
          <div role="row" style="display: contents">
            <span class="sb-schedule__head sb-schedule__time" role="columnheader">Time</span>
            <span v-for="doctor in columns" :key="doctor" class="sb-schedule__head" role="columnheader"><Avatar :name="doctor.replace('Dr. ', '')" size="sm" />{{ doctor }}</span>
          </div>
          <div v-for="time in times" :key="time" role="row" style="display: contents">
            <span class="sb-schedule__time" role="rowheader">{{ time }}</span>
            <div v-for="doctor in columns" :key="doctor + time" role="cell">
              <button v-if="booked[doctor + ' ' + time]" type="button" class="sb-slot" :data-tone="booked[doctor + ' ' + time].tone">
                <strong>{{ booked[doctor + ' ' + time].name }}</strong>
                <small>{{ booked[doctor + ' ' + time].what }}</small>
              </button>
              <button v-else type="button" class="sb-free" :aria-label="'Book ' + doctor + ' at ' + time" @click="booking = { doctor, time }">+ {{ time }}</button>
            </div>
          </div>
        </div>
        <Dialog :open="booking !== null" size="sm" title="New visit" :description="booking ? booking.doctor + ' at ' + booking.time : ''" @update:open="v => !v && (booking = null)">
          <div class="sb-stack">
            <Field label="Patient" required><Select v-model="patient" :options="options" searchable placeholder="Find by name or phone" /></Field>
            <Field label="Service"><Input placeholder="Filling" /></Field>
          </div>
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Cancel</Button><Button :disabled="!patient" @click="book(close)">Book</Button></template>
        </Dialog>
      </DeskShell>`,
  }),
}
