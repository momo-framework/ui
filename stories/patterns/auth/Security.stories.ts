import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useConfirm, useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { icon, nav } from '../../nav.ts'
import { parts, useShake, wait } from './blocks.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Security',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

type Story = StoryObj

const components = parts

const sessionList = [
  { id: 1, device: 'Chrome on Windows', place: 'Yerevan, Armenia', ip: '37.252.81.14', when: 'Now', kind: 'lucide:monitor', current: true },
  { id: 2, device: 'Safari on iPhone 15', place: 'Yerevan, Armenia', ip: '5.77.204.19', when: '2 hours ago', kind: 'lucide:smartphone', current: false },
  { id: 3, device: 'Momo Desk for Windows', place: 'Gyumri, Armenia', ip: '46.162.193.4', when: 'Yesterday, 18:20', kind: 'lucide:monitor', current: false },
  { id: 4, device: 'Firefox on Linux', place: 'Frankfurt, Germany', ip: '91.204.12.7', when: '3 days ago', kind: 'lucide:globe', current: false },
]

const history = [
  { id: 1, when: '6 Nov, 10:42', device: 'Chrome on Windows', place: 'Yerevan', method: 'Password and app', result: 'Success' },
  { id: 2, when: '6 Nov, 08:03', device: 'Safari on iPhone', place: 'Yerevan', method: 'Passkey', result: 'Success' },
  { id: 3, when: '5 Nov, 23:17', device: 'Firefox on Linux', place: 'Frankfurt', method: 'Password', result: 'Blocked' },
  { id: 4, when: '5 Nov, 23:16', device: 'Firefox on Linux', place: 'Frankfurt', method: 'Password', result: 'Wrong password' },
  { id: 5, when: '5 Nov, 18:20', device: 'Momo Desk for Windows', place: 'Gyumri', method: 'Password and SMS', result: 'Success' },
  { id: 6, when: '4 Nov, 09:00', device: 'Chrome on Windows', place: 'Yerevan', method: 'Password and app', result: 'Success' },
]

const resultTone = (result: string) => (result === 'Success' ? 'positive' : result === 'Blocked' ? 'negative' : 'warning')

export const Overview: Story = {
  parameters: note('The security page of an account inside the app: a score, the ways to sign in, the devices and the danger zone, each with its own action.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const confirm = useConfirm()
      const app = ref(true)
      const sms = ref(false)
      const alerts = ref(true)
      const passkeys = ref([{ id: 1, name: 'MacBook Touch ID', added: '2 March' }, { id: 2, name: 'YubiKey 5C', added: '14 June' }])
      const score = computed(() => 40 + (app.value ? 30 : 0) + (sms.value ? 10 : 0) + (passkeys.value.length ? 20 : 0))
      const toggleApp = async (next: boolean) => {
        if (!next && !(await confirm({ title: 'Turn off the authenticator?', description: 'Sign in becomes a password only. The administrator gets a letter.', confirmLabel: 'Turn off', tone: 'negative' }))) {
          return
        }
        app.value = next
        toast.add({ tone: next ? 'positive' : 'warning', title: next ? 'Authenticator on' : 'Authenticator off' })
      }
      const removeKey = async (key: { id: number, name: string, added: string }) => {
        if (await confirm({ title: `Remove ${key.name}?`, confirmLabel: 'Remove', tone: 'negative' })) {
          passkeys.value = passkeys.value.filter(k => k.id !== key.id)
          toast.add({ title: `${key.name} removed`, action: { label: 'Undo', onClick: () => passkeys.value.push(key) } })
        }
      }
      const addKey = async () => {
        await wait(900)
        passkeys.value.push({ id: Date.now(), name: 'Pixel 8 fingerprint', added: 'Today' })
        toast.success('Passkey added')
      }
      return {
        nav: nav.map(n => ({ ...n, active: false })),
        settings: [{ label: 'Profile', icon: icon('user') }, { label: 'Security', icon: icon('settings'), active: true }],
        app,
        sms,
        alerts,
        passkeys,
        score,
        toggleApp,
        removeKey,
        addKey,
        sessions: sessionList.slice(0, 3),
      }
    },
    template: `
      <AppShell>
        <template #brand><AuthBrand /></template>
        <template #sidebar><NavList :items="nav" /><NavList title="Account" :items="settings" /></template>
        <template #header><span style="flex: 1" /><Avatar name="Anna Hovhannisyan" size="sm" /></template>
        <Container size="lg" padding="none">
          <div class="sb-stack">
            <Breadcrumbs :items="[{ label: 'Account', href: '#' }, { label: 'Security' }]" />
            <div class="sb-auth-between">
              <h1 class="sb-auth-title">Security</h1>
              <Badge :tone="score >= 80 ? 'positive' : 'warning'" dot>{{ score >= 80 ? 'Well protected' : 'Can be better' }}</Badge>
            </div>
            <Grid min="12rem" gap="md">
              <Card padding="md" variant="filled"><Stat label="Protection" :value="score + '%'" hint="Of what the account can have" /></Card>
              <Card padding="md" variant="filled"><Stat label="Active devices" :value="sessions.length" /></Card>
              <Card padding="md" variant="filled"><Stat label="Blocked tries this week" :value="2" :delta="-3" invert delta-label="vs last week" /></Card>
            </Grid>
            <Progress :value="score" :tone="score >= 80 ? 'positive' : 'warning'" size="sm" label="Protection of the account" />
            <Panel title="Ways to sign in" :level="2">
              <ul class="sb-auth-list" aria-label="Ways to sign in">
                <li><Icon name="lucide:lock" /><span class="sb-auth-list__text"><strong>Password</strong><small>Changed 4 months ago</small></span><Button size="sm" variant="outline" tone="neutral">Change</Button></li>
                <li><Icon name="lucide:smartphone" /><span class="sb-auth-list__text"><strong>Authenticator app</strong><small>{{ app ? 'On since 2 March' : 'Off' }}</small></span><Switch :model-value="app" label="Authenticator app" @update:model-value="toggleApp" /></li>
                <li><Icon name="lucide:message-square" /><span class="sb-auth-list__text"><strong>SMS codes</strong><small>+374 •• ••• 118</small></span><Switch v-model="sms" label="SMS codes" /></li>
                <li><Icon name="lucide:lock" /><span class="sb-auth-list__text"><strong>Recovery codes</strong><small>6 of 8 left</small></span><Button size="sm" variant="outline" tone="neutral">Show</Button></li>
              </ul>
            </Panel>
            <Panel title="Passkeys" description="Sign in with a fingerprint, a face or a key" :level="2">
              <template #actions><Button size="sm" @click="addKey"><template #leading><Icon name="lucide:plus" /></template>Add a passkey</Button></template>
              <MotionGroup tag="ul" preset="fade-start" class="sb-auth-list" aria-label="Passkeys">
                <li v-for="key in passkeys" :key="key.id"><Icon name="lucide:key-round" /><span class="sb-auth-list__text"><strong>{{ key.name }}</strong><small>Added {{ key.added }}</small></span><Button size="sm" variant="ghost" tone="negative" @click="removeKey(key)">Remove</Button></li>
              </MotionGroup>
              <EmptyState v-if="!passkeys.length" title="No passkeys" description="A passkey is faster than a password and cannot be phished." />
            </Panel>
            <Panel title="Where you are signed in" :level="2">
              <template #actions><Button size="sm" variant="link">All devices</Button></template>
              <ul class="sb-auth-list" aria-label="Devices">
                <li v-for="s in sessions" :key="s.id"><Icon :name="s.kind" /><span class="sb-auth-list__text"><strong>{{ s.device }}</strong><small>{{ s.place }}, {{ s.when }}</small></span><Badge v-if="s.current" tone="positive">This device</Badge></li>
              </ul>
            </Panel>
            <Panel title="Alerts" :level="2"><Switch v-model="alerts" label="Email me when someone signs in from a new device" /></Panel>
            <Panel title="Danger zone" :level="2">
              <div class="sb-auth-between"><span><strong>Delete the account</strong><div class="sb-caption">Your visits and notes stay with the clinic.</div></span><Button variant="outline" tone="negative">Delete the account</Button></div>
            </Panel>
          </div>
        </Container>
      </AppShell>`,
  }),
}

export const Sessions: Story = {
  parameters: note('Every place the account is signed in. One click ends a session, the list folds the row away; signing out everywhere asks first.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const confirm = useConfirm()
      const list = ref([...sessionList])
      const end = (id: number) => {
        const item = list.value.find(s => s.id === id)
        list.value = list.value.filter(s => s.id !== id)
        toast.add({ title: `Signed out of ${item?.device}` })
      }
      const endAll = async () => {
        if (await confirm({ title: 'Sign out everywhere else?', description: `${list.value.length - 1} devices lose access at once. This one stays.`, confirmLabel: 'Sign out', tone: 'negative' })) {
          list.value = list.value.filter(s => s.current)
          toast.success('Other devices signed out')
        }
      }
      return { list, end, endAll }
    },
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <h1 class="sb-auth-title" style="margin-block-end: 1.5rem">Devices</h1>
        <Panel title="Where you are signed in" :description="list.length + ' sessions'" :level="2" style="max-width: 44rem">
          <template #actions><Button size="sm" variant="outline" tone="negative" :disabled="list.length < 2" @click="endAll"><template #leading><Icon name="lucide:log-out" /></template>Sign out everywhere else</Button></template>
          <MotionGroup tag="ul" preset="fade-start" :stagger="0.05" appear class="sb-auth-list" aria-label="Sessions">
            <li v-for="s in list" :key="s.id">
              <span class="sb-auth-badge" :data-tone="s.place.includes('Germany') ? 'warning' : 'info'" style="width: 2.5rem; height: 2.5rem; font-size: 1.25rem" aria-hidden="true"><Icon :name="s.kind" /></span>
              <span class="sb-auth-list__text">
                <span class="sb-row"><strong>{{ s.device }}</strong><Badge v-if="s.current" tone="positive" dot>This device</Badge><Badge v-else-if="s.place.includes('Germany')" tone="warning">New place</Badge></span>
                <small>{{ s.place }}, <span dir="ltr">{{ s.ip }}</span>, {{ s.when }}</small>
              </span>
              <Tooltip v-if="!s.current" text="End this session"><Button square size="sm" variant="ghost" tone="negative" :aria-label="'Sign out of ' + s.device" @click="end(s.id)"><Icon name="lucide:log-out" /></Button></Tooltip>
            </li>
          </MotionGroup>
        </Panel>
      </div>`,
  }),
}

export const SignInHistory: Story = {
  parameters: note('A table of the last sign ins with the result as a word and a colour; blocked rows lead to a report.'),
  render: () => ({
    components,
    setup: () => ({
      history,
      resultTone,
      tab: ref('all'),
      columns: [
        { key: 'when', label: 'When', width: '9rem' },
        { key: 'device', label: 'Device' },
        { key: 'place', label: 'Place', width: '8rem' },
        { key: 'method', label: 'Method' },
        { key: 'result', label: 'Result', width: '10rem' },
      ],
    }),
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <h1 class="sb-auth-title" style="margin-block-end: 1.5rem">Sign in history</h1>
        <Panel title="Last 30 days" :level="2" flush>
          <template #actions><Button size="sm" variant="outline" tone="neutral"><template #leading><Icon name="lucide:download" /></template>Export CSV</Button></template>
          <div class="sb-stack-sm" style="padding-inline: var(--m-space-lg)">
            <Tabs v-model="tab" label="Filter" :items="[{ value: 'all', label: 'All', count: history.length }, { value: 'failed', label: 'Failed', count: history.filter(h => h.result !== 'Success').length }]" />
          </div>
          <DataTable :rows="tab === 'all' ? history : history.filter(h => h.result !== 'Success')" :columns="columns" row-key="id" label="Sign ins">
            <template #cell-result="{ row }"><Badge :tone="resultTone(row.result)" dot>{{ row.result }}</Badge></template>
          </DataTable>
        </Panel>
      </div>`,
  }),
}

export const ConfirmIdentity: Story = {
  parameters: note('Before a sensitive change the app asks for the password again, even inside a session. The dialog keeps the place of the person.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const open = ref(true)
      const password = ref('')
      const busy = ref(false)
      const error = ref<string | null>(null)
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const confirmIt = async () => {
        busy.value = true
        error.value = null
        await wait(800)
        busy.value = false
        if (password.value === '' || password.value === 'wrong') {
          error.value = password.value === '' ? 'Enter the password' : 'The password does not match'
          shake()
          return
        }
        open.value = false
        password.value = ''
        toast.success('Confirmed for 10 minutes', { description: 'Now you can change the email.' })
      }
      return { open, password, busy, error, box, confirmIt }
    },
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <h1 class="sb-auth-title" style="margin-block-end: 1.5rem">Profile</h1>
        <Panel title="Email" :level="2" style="max-width: 36rem">
          <div class="sb-auth-between"><span dir="ltr">anna@smile.am</span><Button size="sm" variant="outline" tone="neutral" @click="open = true">Change</Button></div>
        </Panel>
        <Dialog v-model:open="open" size="sm" title="Confirm it is you" description="Changing the email needs the password. We will not ask again for 10 minutes.">
          <form ref="box" class="sb-stack" novalidate @submit.prevent="confirmIt">
            <PasswordField v-model="password" :error="error" hint='Any password works, "wrong" fails' />
            <Divider align="center">or</Divider>
            <Button block variant="outline" tone="neutral"><template #leading><Icon name="lucide:fingerprint" /></template>Use a passkey</Button>
          </form>
          <template #footer="{ close }"><Button variant="ghost" tone="neutral" @click="close">Cancel</Button><Button :loading="busy" @click="confirmIt">Confirm</Button></template>
        </Dialog>
      </div>`,
  }),
}

export const NewDeviceAlert: Story = {
  parameters: note('The account noticed a sign in from a new place. The banner on top asks one question and gives two answers.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const state = ref<'ask' | 'mine' | 'not'>('ask')
      return { state, toast }
    },
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <div class="sb-stack" style="max-width: 44rem">
          <h1 class="sb-auth-title">Today</h1>
          <Motion preset="unfold" mode="out-in">
            <Alert v-if="state === 'ask'" key="ask" tone="warning" title="New sign in from Frankfurt, Germany">
              Firefox on Linux, 23:16 yesterday. Was it you?
              <template #actions><Button size="sm" variant="outline" tone="neutral" @click="state = 'mine'">Yes, it was me</Button><Button size="sm" tone="negative" @click="state = 'not'">No, secure the account</Button></template>
            </Alert>
            <Alert v-else-if="state === 'mine'" key="mine" tone="positive" title="Thanks, noted" dismissible @dismiss="state = 'ask'">We will not ask about this device again.</Alert>
            <Alert v-else key="not" tone="negative" title="We signed that device out">Now change the password and turn on the second factor.<template #actions><Button size="sm" tone="negative">Change the password</Button></template></Alert>
          </Motion>
          <Skeleton :lines="4" />
        </div>
      </div>`,
  }),
}

export const AddPasskey: Story = {
  parameters: note('Adding a passkey from the settings: why, the browser prompt, a name for the key.'),
  render: () => ({
    components,
    setup() {
      const state = ref<'intro' | 'waiting' | 'name' | 'done'>('intro')
      const name = ref('Chrome on Windows')
      const start = async () => {
        state.value = 'waiting'
        await wait(1500)
        state.value = 'name'
      }
      return { state, name, start }
    },
    template: `
      <AuthLayout variant="centered" :top="false">
        <AuthCard>
          <Motion preset="blur-up" mode="out-in">
            <div v-if="state === 'intro' || state === 'waiting'" key="intro" class="sb-stack">
              <AuthHeading icon="lucide:fingerprint" :pulse="state === 'waiting'" title="Add a passkey" lead="Sign in with the fingerprint or face of this device. Nothing to remember, nothing to steal." />
              <MotionGroup tag="ul" preset="fade-up" :stagger="0.08" appear class="sb-auth-rules">
                <li v-for="p in ['Faster than a password and a code', 'Works only on momo.app, phishing pages get nothing', 'Syncs between your devices of one account']" :key="p" data-met><Icon name="lucide:circle-check" />{{ p }}</li>
              </MotionGroup>
              <Button block size="lg" :loading="state === 'waiting'" @click="start">Continue</Button>
            </div>
            <form v-else-if="state === 'name'" key="name" class="sb-stack" novalidate @submit.prevent="state = 'done'">
              <AuthHeading icon="lucide:key-round" title="Name the passkey" lead="So you know it in the list later." />
              <Field label="Name"><Input v-model="name" /></Field>
              <Button type="submit" block size="lg">Save</Button>
            </form>
            <div v-else key="done" class="sb-stack"><AuthHeading icon="lucide:circle-check" tone="positive" center title="Passkey added" :lead="name + ' can sign you in now.'" /></div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const DeleteAccount: Story = {
  parameters: note('The danger zone done right: what goes and what stays, typing the email to confirm, a red button only at the end.'),
  render: () => ({
    components,
    setup() {
      const typed = ref('')
      const reason = ref<string | null>(null)
      const busy = ref(false)
      const done = ref(false)
      const remove = async () => {
        busy.value = true
        await wait(1200)
        busy.value = false
        done.value = true
      }
      return { typed, reason, busy, done, remove }
    },
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <h1 class="sb-auth-title" style="margin-block-end: 1.5rem">Delete the account</h1>
        <Motion preset="blur-up" mode="out-in">
          <Panel v-if="!done" key="form" title="This cannot be undone" :level="2" style="max-width: 36rem">
            <div class="sb-stack">
              <Grid :columns="2" gap="md" min="12rem">
                <div class="sb-stack-sm"><strong>Goes away</strong><ul class="sb-auth-rules"><li><Icon name="lucide:x" />Your sign in and passkeys</li><li><Icon name="lucide:x" />Your settings and drafts</li></ul></div>
                <div class="sb-stack-sm"><strong>Stays with the clinic</strong><ul class="sb-auth-rules"><li data-met><Icon name="lucide:check" />Visits you booked</li><li data-met><Icon name="lucide:check" />Notes in the cards</li></ul></div>
              </Grid>
              <Field label="Why are you leaving?" optional><Select v-model="reason" placeholder="Pick a reason" :options="[{ value: 'job', label: 'I left the clinic' }, { value: 'dup', label: 'I have another account' }, { value: 'other', label: 'Something else' }]" /></Field>
              <Field label="Type anna@smile.am to confirm"><Input v-model="typed" type="email" autocomplete="off" /></Field>
            </div>
            <template #footer><Button variant="ghost" tone="neutral">Keep the account</Button><Button tone="negative" :disabled="typed !== 'anna@smile.am'" :loading="busy" @click="remove"><template #leading><Icon name="lucide:trash-2" /></template>Delete forever</Button></template>
          </Panel>
          <EmptyState v-else key="done" title="Account deleted" description="We sent a copy of your data to anna@smile.am. Goodbye." />
        </Motion>
      </div>`,
  }),
}
