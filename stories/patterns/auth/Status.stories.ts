import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { note } from '../../kit.ts'
import { parts, useCountdown, wait } from './blocks.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Status pages',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

type Story = StoryObj

const components = parts

const page = (code: string, title: string, lead: string, actions: string, extra = '') => `
  <AuthLayout variant="cover">
    <AuthCard :boxed="false" preset="fade">
      <div class="sb-stack" style="justify-items: center; text-align: center">
        <span v-reveal="{ split: 'chars', preset: 'drop', stagger: 0.08 }" class="sb-auth-code" aria-hidden="true">${code}</span>
        <h1 v-reveal="{ preset: 'fade-up', delay: 0.2 }" class="sb-auth-title">${title}</h1>
        <p v-reveal="{ preset: 'fade-up', delay: 0.3 }" class="sb-auth-lead">${lead}</p>
        ${extra}
        <div v-reveal="{ preset: 'fade-up', delay: 0.4 }" class="sb-row" style="justify-content: center">${actions}</div>
      </div>
    </AuthCard>
  </AuthLayout>`

export const SignedOut: Story = {
  parameters: note('After signing out: what happened, and the way back in.'),
  render: () => ({
    components,
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <AuthHeading icon="lucide:log-out" center title="You signed out" lead="This computer no longer has access. Close the browser if others use it." />
          <Button block size="lg"><template #leading><Icon name="lucide:log-in" /></template>Sign in again</Button>
          <Button block variant="ghost" tone="neutral">Sign in with another account</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const SigningOut: Story = {
  parameters: note('Signing out takes a moment while the drafts sync. The page shows what it waits for.'),
  render: () => ({
    components,
    setup() {
      const step = ref(0)
      const run = async () => {
        for (const i of [1, 2, 3]) {
          await wait(900)
          step.value = i
        }
      }
      void run()
      return { step }
    },
    template: `
      <AuthLayout variant="centered" :top="false">
        <AuthCard>
          <AuthHeading :icon="step < 3 ? 'lucide:refresh-cw' : 'lucide:circle-check'" :tone="step < 3 ? 'primary' : 'positive'" center :title="step < 3 ? 'Signing out' : 'Signed out'" />
          <ul class="sb-auth-rules" aria-live="polite">
            <li v-for="(item, i) in ['Saving 2 drafts of visits', 'Ending the session on the server', 'Clearing this browser']" :key="item" :data-met="step > i || undefined">
              <Motion preset="pop" mode="out-in"><Spinner v-if="step === i" key="s" size="sm" :label="item" /><Icon v-else :key="String(step > i)" :name="step > i ? 'lucide:circle-check' : 'lucide:minus'" /></Motion>{{ item }}
            </li>
          </ul>
          <Progress :value="step / 3 * 100" size="sm" label="Signing out" />
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Unauthorized: Story = {
  render: () => ({
    components,
    template: page('401', 'Sign in to see this page', 'The link leads inside the desk of a clinic. Sign in and we bring you back here.', `<Button size="lg"><template #leading><Icon name="lucide:log-in" /></template>Sign in</Button>`),
  }),
}

export const Forbidden: Story = {
  render: () => ({
    components,
    setup: () => ({ asked: ref(false) }),
    template: page('403', 'No access to the reports', 'Your role is Operator. Reports open for Owners and Administrators of Smile Dental.', `<Button size="lg" :disabled="asked" @click="asked = true">{{ asked ? 'Request sent' : 'Ask for access' }}</Button><Button size="lg" variant="ghost" tone="neutral">Back to the desk</Button>`, `<Tag tone="neutral"><template #leading><Avatar name="Armen Sahakyan" size="sm" /></template>Armen Sahakyan, Operator</Tag>`),
  }),
}

export const NotFound: Story = {
  render: () => ({
    components,
    template: page('404', 'This page is not here', 'The patient may have been merged with another card, or the link has a typo.', `<Button size="lg"><template #leading><Icon name="lucide:search" /></template>Search patients</Button><Button size="lg" variant="ghost" tone="neutral">Back to the desk</Button>`, `<Input type="search" placeholder="Name or last digits of the phone" aria-label="Search" style="width: min(22rem, 100%)"><template #leading><Icon name="lucide:search" /></template></Input>`),
  }),
}

export const ServerError: Story = {
  render: () => ({
    components,
    setup() {
      const busy = ref(false)
      const retry = async () => {
        busy.value = true
        await wait(1200)
        busy.value = false
      }
      return { busy, retry }
    },
    template: page('500', 'Something broke on our side', 'Your data is safe. We already know and are fixing it.', `<Button size="lg" :loading="busy" @click="retry"><template #leading><Icon name="lucide:refresh-cw" /></template>Try again</Button><Button size="lg" variant="ghost" tone="neutral">Status of Momo</Button>`, `<span class="sb-code">Error id 7f3a-91c2, 6 Nov 10:42</span>`),
  }),
}

export const Maintenance: Story = {
  parameters: note('Planned work with a live countdown and what still works meanwhile.'),
  render: () => ({
    components,
    setup() {
      const { left } = useCountdown(59)
      return { left }
    },
    template: `
      <AuthLayout variant="cover">
        <AuthCard wide>
          <AuthHeading icon="lucide:settings" tone="info" center title="Momo Desk is being updated" lead="Back at 03:00 Yerevan time. Booking by phone works as usual." />
          <Grid :columns="3" gap="md">
            <Card v-for="u in [{ l: 'Hours', v: '00' }, { l: 'Minutes', v: '14' }, { l: 'Seconds', v: String(left).padStart(2, '0') }]" :key="u.l" variant="filled" padding="md" style="text-align: center">
              <Motion preset="fade-down" mode="out-in"><strong :key="u.v" style="display: block; font-size: var(--m-font-size-xxl)">{{ u.v }}</strong></Motion>
              <span class="sb-caption">{{ u.l }}</span>
            </Card>
          </Grid>
          <Timeline :items="[{ id: 1, title: 'Update started', time: '02:30', tone: 'positive' }, { id: 2, title: 'Moving the schedules', time: 'Now', tone: 'info' }, { id: 3, title: 'Desk opens', time: '03:00' }]" />
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Suspended: Story = {
  parameters: note('The clinic did not pay. The owner sees why and how to fix it, the staff see whom to ask.'),
  render: () => ({
    components,
    setup: () => ({ role: ref('owner') }),
    template: `
      <AuthLayout variant="centered">
        <AuthCard wide>
          <SegmentedControl v-model="role" label="Seen by" :options="[{ value: 'owner', label: 'Owner' }, { value: 'staff', label: 'Staff' }]" size="sm" style="justify-self: center" />
          <Motion preset="fade" mode="out-in">
            <div v-if="role === 'owner'" key="owner" class="sb-stack">
              <AuthHeading icon="lucide:lock" tone="negative" center title="The desk of Smile Dental is paused" lead="The payment of 24,000 AMD for November did not pass on 1 November. Data is kept for 60 days." />
              <Alert tone="negative" title="Card •••• 4417 declined">The bank said the card expired.</Alert>
              <Button block size="lg">Pay now</Button>
            </div>
            <div v-else key="staff" class="sb-stack">
              <AuthHeading icon="lucide:lock" tone="warning" center title="The desk is paused for now" lead="Lusine Grigoryan, the owner, needs to update the payment. Nothing of yours is lost." />
              <Button block variant="outline" tone="neutral">Tell Lusine</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Offline: Story = {
  parameters: note('No connection: the desk keeps the input and retries on its own.'),
  render: () => ({
    components,
    setup() {
      const { left, start } = useCountdown(10)
      return { left, start }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <AuthHeading icon="lucide:globe" tone="warning" center title="No connection" lead="Check the cable or Wi-Fi. What you typed is kept on this computer." />
          <Progress :value="(10 - left) * 10" size="sm" tone="warning" :label="left > 0 ? 'Next try in ' + left + ' s' : 'Trying'" />
          <Button block @click="start"><template #leading><Icon name="lucide:refresh-cw" /></template>Try now</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}
