import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, onBeforeUnmount, ref } from 'vue'
import { useConfirm, useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { parts, recoveryCodes, useShake, wait } from './blocks.ts'
import { SignedIn } from './forms.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Two factors',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

type Story = StoryObj

const components = { ...parts, SignedIn }

const methods = [
  { value: 'app', label: 'Authenticator app', description: 'A code of 6 digits from Google Authenticator, 1Password or Aegis', icon: 'lucide:smartphone' },
  { value: 'push', label: 'Approve on the phone', description: 'A notification in the Momo app on Pixel 8', icon: 'lucide:circle-check' },
  { value: 'key', label: 'Security key or passkey', description: 'YubiKey or the fingerprint of this computer', icon: 'lucide:key-round' },
  { value: 'sms', label: 'SMS to +374 •• ••• 118', description: 'Slower, depends on the operator', icon: 'lucide:message-square' },
  { value: 'email', label: 'Email to a•••@smile.am', description: 'A code of 8 characters', icon: 'lucide:mail' },
  { value: 'recovery', label: 'Recovery code', description: 'One of the codes you saved when you turned it on', icon: 'lucide:lock' },
]

const otherWays = `
  <Menu :items="[{ label: 'Code by SMS' }, { label: 'Security key' }, { label: 'Recovery code' }, { label: 'I lost access to all of them', separated: true }]" label="Other ways">
    <template #trigger="{ props }"><Button v-bind="props" variant="link" size="sm">Use another way<template #trailing><Icon name="lucide:chevron-down" /></template></Button></template>
  </Menu>`

export const AuthenticatorCode: Story = {
  parameters: note('The second step after the password. The code submits itself when the last digit lands, zeros fail with a shake and the tries count down.'),
  render: () => ({
    components,
    setup: () => ({ done: ref(false), trust: ref(true) }),
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-up" mode="out-in">
            <div v-if="!done" key="code" class="sb-stack">
              <AuthHeading icon="lucide:shield-check" title="Two factor check" lead="Open the authenticator app and enter the code for Momo Desk." />
              <CodeForm @verified="done = true" />
              <Checkbox v-model="trust" label="Trust this computer for 30 days" />
              <div class="sb-auth-between">${otherWays}<Button variant="link" size="sm">Sign out</Button></div>
            </div>
            <SignedIn v-else key="done" email="anna@smile.am" @back="done = false" />
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const SmsCode: Story = {
  parameters: note('A code by SMS with a countdown before a second one. The phone is half hidden.'),
  render: () => ({
    components,
    setup: () => ({ done: ref(false) }),
    template: `
      <AuthLayout variant="split" hero="plain">
        <AuthCard :boxed="false">
          <Motion preset="fade-start" mode="out-in">
            <div v-if="!done" key="code" class="sb-stack">
              <AuthHeading icon="lucide:message-square" title="Enter the code from the SMS">We sent it to <strong dir="ltr">+374 •• ••• 118</strong></AuthHeading>
              <CodeForm label="Code from the SMS" resend @verified="done = true" />
              ${otherWays}
            </div>
            <SignedIn v-else key="done" email="anna@smile.am" @back="done = false" />
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const EmailCode: Story = {
  parameters: note('Letters and digits, 8 of them, hidden while typing on a shared screen.'),
  render: () => ({
    components,
    setup: () => ({ done: ref(false), masked: ref(true) }),
    template: `
      <AuthLayout variant="cover">
        <AuthCard>
          <AuthHeading icon="lucide:mail" title="Check your email">A code of 8 characters went to <strong>a•••@smile.am</strong></AuthHeading>
          <CodeForm :length="8" type="alphanumeric" :mask="masked" size="md" label="Code from the email" resend @verified="done = true" />
          <Switch v-model="masked" label="Hide the characters" />
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const ChooseMethod: Story = {
  parameters: note('All the ways of the account in one list with icons. The chosen way opens its own form, Back returns to the list.'),
  render: () => ({
    components,
    setup() {
      const method = ref('app')
      const chosen = ref<string | null>(null)
      const label = computed(() => methods.find(m => m.value === chosen.value))
      return { method, chosen, methods, label }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="slide-start" mode="out-in">
            <form v-if="!chosen" key="list" class="sb-stack" novalidate @submit.prevent="chosen = method">
              <AuthHeading title="How do you want to confirm?" lead="The account has several ways. Pick one you have at hand." />
              <RadioGroup v-model="method" :options="methods" label="Way to confirm">
                <template #option="{ option, checked }">
                  <span class="sb-auth-option">
                    <span class="sb-auth-badge" :data-tone="checked ? 'primary' : 'info'" style="width: 2.5rem; height: 2.5rem; font-size: 1.25rem" aria-hidden="true"><Icon :name="methods.find(m => m.value === option.value).icon" /></span>
                    <span><strong>{{ option.label }}</strong><small>{{ option.description }}</small></span>
                  </span>
                </template>
              </RadioGroup>
              <Button type="submit" block size="lg">Continue</Button>
            </form>
            <div v-else key="form" class="sb-stack">
              <Button variant="ghost" tone="neutral" size="sm" style="justify-self: start" @click="chosen = null"><template #leading><Icon name="lucide:arrow-left" /></template>All ways</Button>
              <AuthHeading :icon="label.icon" :title="label.label" :lead="label.description" />
              <CodeForm v-if="chosen === 'app' || chosen === 'sms'" :resend="chosen === 'sms'" />
              <CodeForm v-else-if="chosen === 'email'" :length="8" type="alphanumeric" size="md" resend />
              <Field v-else-if="chosen === 'recovery'" label="Recovery code" hint="Like 4F7K-92QD"><Input autocomplete="off" style="font-family: var(--m-font-mono)" /></Field>
              <Button v-else block size="lg"><template #leading><Icon :name="label.icon" /></template>{{ chosen === 'push' ? 'Send a notification' : 'Use the key' }}</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const SecurityKey: Story = {
  parameters: note('The browser waits for the key. A failure explains itself and offers another try; success turns the badge green.'),
  render: () => ({
    components,
    setup() {
      const state = ref<'idle' | 'waiting' | 'failed' | 'done'>('idle')
      const tries = ref(0)
      const ask = async () => {
        state.value = 'waiting'
        await wait(1600)
        tries.value += 1
        state.value = tries.value === 1 ? 'failed' : 'done'
      }
      const copy = computed(() => ({
        idle: { icon: 'lucide:key-round', tone: 'primary', title: 'Use your security key', lead: 'Insert the key into the USB port, or hold it next to the phone.' },
        waiting: { icon: 'lucide:key-round', tone: 'primary', title: 'Touch the key', lead: 'The light on the key blinks. Touch the metal part.' },
        failed: { icon: 'lucide:triangle-alert', tone: 'negative', title: 'The key did not answer', lead: 'The browser waited 60 seconds. Try again, or use another key of the account.' },
        done: { icon: 'lucide:circle-check', tone: 'positive', title: 'Key accepted', lead: 'YubiKey 5C, added on 2 March.' },
      })[state.value])
      return { state, ask, copy }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-scale" mode="out-in">
            <AuthHeading :key="state" :icon="copy.icon" :tone="copy.tone" :pulse="state === 'waiting'" center :title="copy.title" :lead="copy.lead" />
          </Motion>
          <Button v-if="state !== 'done'" block size="lg" :loading="state === 'waiting'" @click="ask">{{ state === 'failed' ? 'Try again' : 'Use the key' }}</Button>
          <Button v-else block size="lg">Continue<template #trailing><Icon name="lucide:arrow-right" /></template></Button>
          ${otherWays}
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const PushApproval: Story = {
  parameters: note('A notification on the phone with number matching. The page shows the number to tap, a timer and live waiting; the demo approves by itself after a few seconds.'),
  render: () => ({
    components,
    setup() {
      const total = 60
      const left = ref(total)
      const state = ref<'waiting' | 'approved' | 'denied' | 'expired'>('waiting')
      const number = ref(47)
      let timer: ReturnType<typeof setInterval> | undefined
      const start = () => {
        clearInterval(timer)
        state.value = 'waiting'
        left.value = total
        number.value = 10 + Math.floor(Math.random() * 89)
        timer = setInterval(() => {
          left.value -= 1
          if (left.value === total - 6 && state.value === 'waiting') {
            state.value = 'approved'
            clearInterval(timer)
          }
          if (left.value <= 0) {
            state.value = 'expired'
            clearInterval(timer)
          }
        }, 1000)
      }
      start()
      onBeforeUnmount(() => clearInterval(timer))
      const deny = () => {
        clearInterval(timer)
        state.value = 'denied'
      }
      return { total, left, state, number, start, deny }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-up" mode="out-in">
            <div v-if="state === 'waiting'" key="wait" class="sb-stack" style="justify-items: center; text-align: center">
              <AuthHeading icon="lucide:smartphone" pulse center title="Approve on your phone" lead="We sent a notification to Pixel 8. Tap this number there:" />
              <Motion preset="flip-x" appear><span class="sb-auth-number" dir="ltr" aria-live="polite">{{ number }}</span></Motion>
              <Progress style="width: 100%" :value="left / total * 100" size="sm" :label="'Waiting, ' + left + ' seconds left'" />
              <div class="sb-row"><Spinner size="sm" label="Waiting for the phone" /><span class="sb-caption">Waiting for the phone</span></div>
              <div class="sb-row" style="justify-content: center"><Button variant="outline" tone="neutral" @click="start"><template #leading><Icon name="lucide:refresh-cw" /></template>Send again</Button><Button variant="ghost" tone="negative" @click="deny">It was not me</Button></div>
            </div>
            <div v-else-if="state === 'approved'" key="ok" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" center title="Approved" lead="Signed in from Pixel 8 at 10:42." />
              <Progress label="Opening the desk" size="sm" />
            </div>
            <div v-else key="no" class="sb-stack">
              <AuthHeading :icon="state === 'denied' ? 'lucide:shield' : 'lucide:clock'" :tone="state === 'denied' ? 'negative' : 'warning'" center :title="state === 'denied' ? 'Sign in blocked' : 'The request expired'" :lead="state === 'denied' ? 'We blocked this attempt and told the administrator. Change the password if you did not sign in.' : 'Nobody answered on the phone within a minute.'" />
              <Button block size="lg" @click="start">Try again</Button>
              <Button v-if="state === 'denied'" block variant="outline" tone="negative">Change the password</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const RecoveryCode: Story = {
  parameters: note('The last way in. The input takes any case and dashes, a used code fails, the count of codes left is shown after.'),
  render: () => ({
    components,
    setup() {
      const code = ref('')
      const busy = ref(false)
      const error = ref<string | null>(null)
      const done = ref(false)
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const used = ['4F7K-92QD']
      const submit = async () => {
        const clean = code.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
        const formatted = `${clean.slice(0, 4)}-${clean.slice(4, 8)}`
        busy.value = true
        error.value = null
        await wait(800)
        busy.value = false
        if (clean.length !== 8) {
          error.value = 'A recovery code has 8 letters and digits'
        }
        else if (used.includes(formatted)) {
          error.value = 'This code was used on 12 October. Each code works once.'
        }
        else if (!recoveryCodes.includes(formatted)) {
          error.value = 'No such code in this account'
        }
        if (error.value) {
          shake()
          return
        }
        done.value = true
      }
      return { code, busy, error, done, box, submit }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-up" mode="out-in">
            <form v-if="!done" key="form" ref="box" class="sb-stack" novalidate @submit.prevent="submit">
              <AuthHeading icon="lucide:lock" title="Use a recovery code" lead="One of the codes you saved when you turned on the second factor." />
              <Field label="Recovery code" :error="error" hint="Try M8XN-3T6R, or 4F7K-92QD which is used">
                <Input v-model="code" autocomplete="off" spellcheck="false" size="lg" style="font-family: var(--m-font-mono); letter-spacing: .08em" />
              </Field>
              <Button type="submit" block size="lg" :loading="busy">Sign in</Button>
              <p class="sb-auth-foot">No codes either? <Button variant="link" size="sm">Ask the administrator of the clinic</Button></p>
            </form>
            <div v-else key="done" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" title="Signed in" />
              <Alert tone="warning" title="6 codes left">Each code works once. Set up the authenticator again or make new codes soon.<template #actions><Button size="sm" variant="outline" tone="neutral">Make new codes</Button></template></Alert>
              <Button block>Continue to the desk</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const SetupAuthenticator: Story = {
  parameters: note('Turning the second factor on: the app, the QR code with a key to type by hand, a check of the code and the recovery codes the person must save before finishing.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const step = ref(0)
      const back = ref(false)
      const saved = ref(false)
      const verified = ref(false)
      const secret = 'JBSW Y3DP EHPK 3PXP'
      const copied = ref(false)
      const steps = [{ title: 'Get the app' }, { title: 'Scan' }, { title: 'Check' }, { title: 'Save codes' }]
      const go = (to: number) => {
        back.value = to < step.value
        step.value = to
      }
      const copy = async () => {
        await navigator.clipboard?.writeText(secret.replace(/ /g, ''))?.catch(() => undefined)
        copied.value = true
        toast.success('Key copied')
      }
      const finish = () => {
        go(4)
        toast.success('Two factors on', { description: 'Next sign in asks for a code.' })
      }
      return { step, back, saved, verified, secret, copied, steps, go, copy, finish }
    },
    template: `
      <AuthLayout variant="cover">
        <AuthCard wide>
          <AuthHeading title="Turn on two factors" lead="A code from the phone after the password. A stolen password alone stops working." />
          <Stepper v-if="step < 4" :model-value="step" :steps="steps" label="Steps" />
          <Motion :preset="back ? 'slide-end' : 'slide-start'" mode="out-in">
            <div v-if="step === 0" key="0" class="sb-stack">
              <p class="sb-auth-lead">Install an authenticator on the phone. Any of these work:</p>
              <Grid min="10rem" gap="sm">
                <Card v-for="app in ['Google Authenticator', '1Password', 'Aegis', 'Microsoft Authenticator']" :key="app" interactive padding="md" as="button" type="button" @click="go(1)">
                  <span class="sb-row"><Avatar :name="app" size="sm" /><strong style="font-size: var(--m-font-size-sm)">{{ app }}</strong></span>
                </Card>
              </Grid>
              <div class="sb-auth-between"><span /><Button @click="go(1)">I have an app<template #trailing><Icon name="lucide:arrow-right" /></template></Button></div>
            </div>
            <div v-else-if="step === 1" key="1" class="sb-stack">
              <Split side="start" aside-width="12rem" gap="xl" align="center">
                <template #aside><Motion preset="zoom-in" appear><QrCode value="otpauth://totp/Momo:anna@smile.am" /></Motion></template>
                <div class="sb-stack-sm">
                  <strong>Scan the code with the app</strong>
                  <p class="sb-auth-lead">In the app tap Add, then Scan a QR code. Momo Desk with your email shows up in the list.</p>
                  <span class="sb-caption">Cannot scan? Type this key:</span>
                  <div class="sb-auth-secret"><span dir="ltr">{{ secret }}</span><Tooltip :text="copied ? 'Copied' : 'Copy the key'"><Button square size="sm" variant="ghost" tone="neutral" :aria-label="copied ? 'Copied' : 'Copy the key'" @click="copy"><Icon :name="copied ? 'lucide:check' : 'lucide:copy'" /></Button></Tooltip></div>
                </div>
              </Split>
              <div class="sb-auth-between"><Button variant="ghost" tone="neutral" @click="go(0)"><template #leading><Icon name="lucide:arrow-left" /></template>Back</Button><Button @click="go(2)">Next<template #trailing><Icon name="lucide:arrow-right" /></template></Button></div>
            </div>
            <div v-else-if="step === 2" key="2" class="sb-stack">
              <p class="sb-auth-lead">Enter the code the app shows now, so we know it works.</p>
              <CodeForm submit="Check the code" @verified="verified = true; go(3)" />
              <Button variant="ghost" tone="neutral" style="justify-self: start" @click="go(1)"><template #leading><Icon name="lucide:arrow-left" /></template>Back</Button>
            </div>
            <div v-else-if="step === 3" key="3" class="sb-stack">
              <Alert tone="warning" title="Save these codes now">Each opens the account once if the phone is lost. We do not show them again.</Alert>
              <RecoveryCodes @saved="saved = true" />
              <Checkbox v-model="saved" label="I saved the codes in a safe place" />
              <Button block size="lg" :disabled="!saved" @click="finish">Finish</Button>
            </div>
            <div v-else key="4" class="sb-stack">
              <AuthHeading icon="lucide:shield-check" tone="positive" center title="Two factors are on" lead="Next time after the password the desk asks for a code from the app." />
              <DescriptionList layout="inline" :columns="1" :items="[{ key: 'm', label: 'Method', value: 'Authenticator app' }, { key: 'c', label: 'Recovery codes', value: '8 left' }, { key: 'd', label: 'Turned on', value: 'Today, 10:42' }]" />
              <Button v-magnetic block>Back to the settings</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const SetupSms: Story = {
  parameters: note('SMS as a second factor: a number, a code, done. Plain and short.'),
  render: () => ({
    components,
    setup() {
      const step = ref<'phone' | 'code' | 'done'>('phone')
      const phone = ref('')
      const busy = ref(false)
      const send = async () => {
        busy.value = true
        await wait(700)
        busy.value = false
        step.value = 'code'
      }
      return { step, phone, busy, send }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="slide-start" mode="out-in">
            <form v-if="step === 'phone'" key="phone" class="sb-stack" novalidate @submit.prevent="send">
              <AuthHeading icon="lucide:message-square" title="Add a phone" lead="Codes come by SMS when you sign in from a new device." />
              <Field label="Mobile number" hint="Only for codes, never for ads"><Input v-model="phone" type="tel" autocomplete="tel-national" size="lg"><template #leading>+374</template></Input></Field>
              <Alert tone="info">An authenticator app is safer than SMS. You can add both.</Alert>
              <Button type="submit" block size="lg" :loading="busy">Send a code</Button>
            </form>
            <div v-else-if="step === 'code'" key="code" class="sb-stack">
              <AuthHeading title="Enter the code">Sent to <strong dir="ltr">+374 {{ phone || '91 204 118' }}</strong></AuthHeading>
              <CodeForm resend submit="Add the phone" @verified="step = 'done'" />
            </div>
            <div v-else key="done" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" center title="Phone added" />
              <Button block @click="step = 'phone'">Done</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const ManageRecoveryCodes: Story = {
  parameters: note('Codes in the settings: used ones are struck out, new codes need a confirmation because the old ones stop working.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const confirm = useConfirm()
      const codes = ref([...recoveryCodes])
      const used = ref(['4F7K-92QD', 'Q2LB-7W4H'])
      const busy = ref(false)
      const regenerate = async () => {
        if (!(await confirm({ title: 'Make new codes?', description: 'The 8 codes you have now stop working at once.', confirmLabel: 'Make new codes', tone: 'negative' }))) {
          return
        }
        busy.value = true
        await wait(900)
        busy.value = false
        codes.value = codes.value.map(c => [...c].reverse().join('').replace(/^(.{4})-?(.{4}).*$/, '$1-$2'))
        used.value = []
        toast.success('New codes ready', { description: 'Save them before you leave the page.' })
      }
      const left = computed(() => codes.value.length - used.value.length)
      return { codes, used, busy, regenerate, left }
    },
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <h1 class="sb-auth-title" style="margin-block-end: 1.5rem">Security</h1>
        <Panel title="Recovery codes" :description="left + ' of ' + codes.length + ' left'" :level="2" style="max-width: 36rem">
          <template #actions><Badge :tone="left > 4 ? 'positive' : 'warning'" dot>{{ left > 4 ? 'Enough' : 'Running out' }}</Badge></template>
          <div class="sb-stack">
            <Progress :value="left / codes.length * 100" :tone="left > 4 ? 'positive' : 'warning'" size="sm" label="Codes left" />
            <Motion preset="blur" mode="out-in"><RecoveryCodes :key="codes[0]" :codes="codes" :used="used" /></Motion>
          </div>
          <template #footer><Button variant="outline" tone="negative" :loading="busy" @click="regenerate"><template #leading><Icon name="lucide:refresh-cw" /></template>Make new codes</Button></template>
        </Panel>
      </div>`,
  }),
}

export const TrustDevice: Story = {
  parameters: note('After the code: remember this computer or not. Two clear choices with what each means.'),
  render: () => ({
    components,
    setup: () => ({ choice: ref('trust'), done: ref(false) }),
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <AuthHeading icon="lucide:monitor" title="Remember this computer?" lead="Chrome on Windows, Yerevan" />
          <RadioGroup v-model="choice" label="Remember" :options="[{ value: 'trust', label: 'Yes, it is mine', description: 'No code here for 30 days' }, { value: 'once', label: 'No, it is shared', description: 'Ask for a code every time and sign out when the browser closes' }]" />
          <Button block size="lg" :tone="done ? 'positive' : 'primary'" @click="done = true"><template v-if="done" #leading><Icon name="lucide:check" /></template>{{ done ? 'Saved' : 'Continue' }}</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const EnforcedByAdmin: Story = {
  parameters: note('The administrator made two factors required. Days left are counted, after the date the desk does not open without it.'),
  render: () => ({
    components,
    template: `
      <AuthLayout variant="centered">
        <AuthCard wide>
          <AuthHeading icon="lucide:shield" tone="warning" title="Smile Dental asks for two factors" lead="Lusine Grigoryan, the owner, turned it on for all staff on 1 November." />
          <Alert tone="warning" title="4 days left">After 10 November the desk opens only with a second factor.</Alert>
          <Progress :value="60" tone="warning" size="sm" label="6 of 10 days passed" />
          <MotionGroup tag="div" preset="fade-up" :stagger="0.08" appear class="sb-stack-sm">
            <Card v-for="m in [{ i: 'lucide:smartphone', t: 'Authenticator app', d: 'Recommended. Works offline.' }, { i: 'lucide:key-round', t: 'Passkey or security key', d: 'The fastest, nothing to type.' }, { i: 'lucide:message-square', t: 'SMS', d: 'If there is no smartphone.' }]" :key="m.t" interactive padding="md" orientation="horizontal" as="button" type="button">
              <span class="sb-auth-option"><span class="sb-auth-badge" style="width: 2.5rem; height: 2.5rem; font-size: 1.25rem" aria-hidden="true"><Icon :name="m.i" /></span><span><strong>{{ m.t }}</strong><small>{{ m.d }}</small></span></span>
            </Card>
          </MotionGroup>
          <div class="sb-auth-between"><Button variant="ghost" tone="neutral">Remind me tomorrow</Button><Button>Set up now</Button></div>
        </AuthCard>
      </AuthLayout>`,
  }),
}
