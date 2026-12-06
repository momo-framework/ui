import { presets } from '@momo-framework/themes'
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { parts, useCountdown, useShake, wait } from './blocks.ts'
import { accounts, demoHint, emailError, useSignIn, workspaces } from './flows.ts'
import { SignedIn, SignInForm } from './forms.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Sign in',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

type Story = StoryObj

const components = { ...parts, SignInForm, SignedIn }

export const Centered: Story = {
  parameters: note('The default page: a card in the middle, email and password, a shake and a reason on a mistake.'),
  render: () => ({
    components,
    template: `<AuthLayout variant="centered"><AuthCard><SignInForm /></AuthCard></AuthLayout>`,
  }),
}

export const SplitWithQuote: Story = {
  parameters: note('Half of the screen tells about the product, words of the title come one by one, circles drift with the scroll.'),
  render: () => ({
    components,
    template: `<AuthLayout variant="split"><AuthCard :boxed="false" preset="fade-start"><SignInForm providers provider-layout="grid" passkey /></AuthCard></AuthLayout>`,
  }),
}

export const SplitReversed: Story = {
  parameters: note('The same split with the story at the end and numbers instead of a quote.'),
  render: () => ({
    components,
    template: `<AuthLayout variant="split" reverse hero="facts"><AuthCard :boxed="false" preset="fade-end"><SignInForm providers :providers-first="false" /></AuthCard></AuthLayout>`,
  }),
}

export const Cover: Story = {
  parameters: note('A soft gradient of the primary and info colours behind a raised card, providers as icons.'),
  render: () => ({
    components,
    template: `<AuthLayout variant="cover"><AuthCard preset="zoom-in"><SignInForm providers provider-layout="icons" center /></AuthCard></AuthLayout>`,
  }),
}

export const Aside: Story = {
  parameters: note('A wide story and a narrow form panel at the end, for products with a strong brand.'),
  render: () => ({
    components,
    template: `<AuthLayout variant="aside" hero="plain"><AuthCard :boxed="false" preset="slide-end"><SignInForm providers passkey /></AuthCard></AuthLayout>`,
  }),
}

export const IdentifierFirst: Story = {
  parameters: note('Email first, then the way to sign in that the account has: password, passkey or SSO of the company. Steps slide, the chosen account stays on top.'),
  render: () => ({
    components,
    setup() {
      const step = ref<'email' | 'password' | 'sso'>('email')
      const flow = useSignIn({ email: '' })
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const checking = ref(false)
      const problem = ref<string | null>(null)
      const next = async () => {
        problem.value = emailError(flow.email.value)
        if (problem.value) {
          shake()
          return
        }
        checking.value = true
        await wait(700)
        checking.value = false
        step.value = flow.email.value.endsWith('@corp.am') ? 'sso' : 'password'
      }
      return { ...flow, step, box, checking, problem, next, demoHint }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="slide-start" mode="out-in">
            <SignedIn v-if="done" key="done" :email="email" @back="reset(); step = 'email'" />
            <form v-else-if="step === 'email'" key="email" ref="box" class="sb-stack" novalidate aria-label="Email" @submit.prevent="next">
              <AuthHeading title="Sign in" lead="Type the email. We show the way your clinic signs in." />
              <Field label="Email" :error="problem" hint="Try name@corp.am for single sign on">
                <Input v-model="email" type="email" autocomplete="username" size="lg"><template #leading><Icon name="lucide:mail" /></template></Input>
              </Field>
              <Button type="submit" block size="lg" :loading="checking">Continue<template #trailing><Icon name="lucide:arrow-right" /></template></Button>
              <p class="sb-auth-foot">New here? <Button variant="link" size="sm">Create a clinic</Button></p>
            </form>
            <form v-else-if="step === 'password'" key="password" ref="form" class="sb-stack" novalidate aria-label="Password" @submit.prevent="submit">
              <AuthHeading title="Enter the password" />
              <Tag size="md" removable label="Change the email" @remove="step = 'email'"><template #leading><Avatar :name="email" size="sm" /></template>{{ email }}</Tag>
              <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" />
              <Button type="submit" block size="lg" :loading="busy">Sign in</Button>
              <div class="sb-auth-between"><Button variant="link" size="sm">Forgot password?</Button><Button variant="link" size="sm">Email me a link</Button></div>
            </form>
            <div v-else key="sso" class="sb-stack">
              <AuthHeading icon="lucide:building-2" title="Your company signs you in" lead="corp.am uses single sign on. You go to its page and come back here." />
              <Alert tone="info" title="Corp Health Group">Only accounts of the domain corp.am can enter this desk.</Alert>
              <Button block size="lg" @click="done = true"><template #leading><Icon name="lucide:log-in" /></template>Continue to Corp SSO</Button>
              <Button block variant="ghost" tone="neutral" @click="step = 'email'"><template #leading><Icon name="lucide:arrow-left" /></template>Use another email</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const MagicLink: Story = {
  parameters: note('No password: the link comes by email. The waiting state counts down before a second letter.'),
  render: () => ({
    components,
    setup() {
      const email = ref('owner@acme.test')
      const sent = ref(false)
      const busy = ref(false)
      const problem = ref<string | null>(null)
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const send = async () => {
        problem.value = emailError(email.value)
        if (problem.value) {
          shake()
          return
        }
        busy.value = true
        await wait(800)
        busy.value = false
        sent.value = true
      }
      return { email, sent, busy, problem, box, send }
    },
    template: `
      <AuthLayout variant="cover">
        <AuthCard>
          <Motion preset="flip-y" mode="out-in">
            <form v-if="!sent" key="ask" ref="box" class="sb-stack" novalidate aria-label="Magic link" @submit.prevent="send">
              <AuthHeading icon="lucide:link" title="Sign in with a link" lead="We email a link that signs you in on this device. No password to remember." />
              <Field label="Work email" :error="problem"><Input v-model="email" type="email" autocomplete="email" size="lg"><template #leading><Icon name="lucide:mail" /></template></Input></Field>
              <Button type="submit" block size="lg" :loading="busy">Email me a link</Button>
              <Divider align="center">or</Divider>
              <Button block variant="outline" tone="neutral">Sign in with a password</Button>
            </form>
            <div v-else key="sent" class="sb-stack">
              <AuthHeading icon="lucide:mail" pulse center title="Check your inbox">We sent a link to <strong>{{ email }}</strong>. It works for 15 minutes and only once.</AuthHeading>
              <div class="sb-row" style="justify-content: center">
                <Button variant="outline" tone="neutral" as="a" href="#">Open Gmail</Button>
                <Button variant="outline" tone="neutral" as="a" href="#">Open Outlook</Button>
              </div>
              <ResendTimer label="Send the link again" />
              <Button variant="ghost" tone="neutral" @click="sent = false"><template #leading><Icon name="lucide:arrow-left" /></template>Use another email</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const PasskeyFirst: Story = {
  parameters: note('A passkey is the main button, the password hides behind a link. The badge breathes while the browser waits for the finger.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const state = ref<'idle' | 'waiting' | 'done' | 'password'>('idle')
      const flow = useSignIn()
      const ask = async () => {
        state.value = 'waiting'
        await wait(1800)
        state.value = 'done'
        toast.success('Signed in with a passkey')
      }
      return { state, ask, ...flow, demoHint }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-scale" mode="out-in">
            <div v-if="state === 'idle' || state === 'waiting'" key="key" class="sb-stack">
              <AuthHeading icon="lucide:fingerprint" :pulse="state === 'waiting'" center title="Sign in with a passkey" :lead="state === 'waiting' ? 'Touch the sensor or look at the camera of this device.' : 'Your fingerprint, face or the PIN of this device. Nothing to type.'" />
              <Button block size="lg" :loading="state === 'waiting'" @click="ask"><template #leading><Icon name="lucide:key-round" /></template>Use a passkey</Button>
              <Button v-if="state === 'waiting'" block variant="ghost" tone="neutral" @click="state = 'idle'">Cancel</Button>
              <Divider align="center">trouble with the passkey?</Divider>
              <div class="sb-row" style="justify-content: center"><Button variant="link" size="sm" @click="state = 'password'">Use a password</Button><Button variant="link" size="sm">Use a phone</Button></div>
            </div>
            <form v-else-if="state === 'password' && !done" key="password" ref="form" class="sb-stack" novalidate aria-label="Password" @submit.prevent="submit">
              <AuthHeading title="Sign in with a password" />
              <Field label="Email"><Input v-model="email" type="email" autocomplete="username" /></Field>
              <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" />
              <Button type="submit" block size="lg" :loading="busy">Sign in</Button>
              <Button block variant="ghost" tone="neutral" @click="state = 'idle'"><template #leading><Icon name="lucide:fingerprint" /></template>Back to the passkey</Button>
            </form>
            <SignedIn v-else key="done" :email="email" @back="state = 'idle'; reset()" />
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const PhoneAndCode: Story = {
  parameters: note('A phone number, then a code by SMS that fills itself from the keyboard suggestion. Zeros fail with a shake, tries count down.'),
  render: () => ({
    components,
    setup() {
      const phone = ref('91 204 118')
      const step = ref<'phone' | 'code' | 'done'>('phone')
      const busy = ref(false)
      const channel = ref('sms')
      const digits = computed(() => phone.value.replace(/\D/g, ''))
      const problem = ref<string | null>(null)
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const send = async () => {
        problem.value = digits.value.length === 8 ? null : `The number has ${digits.value.length} digits, it needs 8 after +374`
        if (problem.value) {
          shake()
          return
        }
        busy.value = true
        await wait(800)
        busy.value = false
        step.value = 'code'
      }
      return { phone, step, busy, channel, problem, box, send }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="slide-start" mode="out-in">
            <form v-if="step === 'phone'" key="phone" ref="box" class="sb-stack" novalidate aria-label="Phone" @submit.prevent="send">
              <AuthHeading icon="lucide:smartphone" title="Sign in by phone" lead="We send a code of 6 digits. Standard rates of the operator apply." />
              <Field label="Phone number" :error="problem" hint="8 digits after +374">
                <Input v-model="phone" type="tel" autocomplete="tel-national" size="lg"><template #leading>+374</template></Input>
              </Field>
              <Field label="Send the code by"><SegmentedControl v-model="channel" block :options="[{ value: 'sms', label: 'SMS' }, { value: 'call', label: 'Call' }, { value: 'tg', label: 'Telegram' }]" /></Field>
              <Button type="submit" block size="lg" :loading="busy">Send the code</Button>
              <p class="sb-auth-foot"><Button variant="link" size="sm">Sign in with email instead</Button></p>
            </form>
            <div v-else-if="step === 'code'" key="code" class="sb-stack">
              <AuthHeading title="Enter the code">Sent by {{ channel === 'sms' ? 'SMS' : channel === 'call' ? 'a call' : 'Telegram' }} to <strong dir="ltr">+374 {{ phone }}</strong>. <Button variant="link" size="sm" @click="step = 'phone'">Change</Button></AuthHeading>
              <CodeForm label="Code from the SMS" resend submit="Sign in" @verified="step = 'done'" />
            </div>
            <SignedIn v-else key="done" :email="'+374 ' + phone" @back="step = 'phone'" />
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const AccountPicker: Story = {
  parameters: note('Accounts remembered on a shared computer of the reception. One click picks a person, a menu forgets it.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const list = ref([...accounts])
      const chosen = ref<typeof accounts[number] | null>(null)
      const flow = useSignIn()
      const pick = (account: typeof accounts[number]) => {
        chosen.value = account
        flow.email.value = account.email
      }
      const forget = (account: typeof accounts[number]) => {
        list.value = list.value.filter(item => item.id !== account.id)
        toast.add({ title: `${account.name} removed from this device`, action: { label: 'Undo', onClick: () => (list.value = [...list.value, account].sort((a, b) => a.id - b.id)) } })
      }
      return { list, chosen, pick, forget, ...flow, demoHint }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="fade-start" mode="out-in">
            <div v-if="!chosen" key="list" class="sb-stack">
              <AuthHeading title="Who is working?" lead="Pick your account on this computer." />
              <MotionGroup tag="ul" preset="fade-up" :stagger="0.06" appear class="sb-auth-list" aria-label="Accounts on this device">
                <li v-for="account in list" :key="account.id">
                  <Avatar :name="account.name" />
                  <button type="button" class="sb-auth-list__text" style="all: unset; display: grid; flex: 1; cursor: pointer; gap: .125rem" @click="pick(account)">
                    <strong>{{ account.name }}</strong><small>{{ account.role }}, {{ account.clinic }}, {{ account.last }}</small>
                  </button>
                  <Menu :items="[{ label: 'Sign in', onSelect: () => pick(account) }, { label: 'Remove from this device', tone: 'negative', separated: true, onSelect: () => forget(account) }]" :label="'Account ' + account.name">
                    <template #trigger="{ props }"><Button v-bind="props" square size="sm" variant="ghost" tone="neutral" :aria-label="'Options for ' + account.name"><Icon name="lucide:ellipsis" /></Button></template>
                  </Menu>
                </li>
              </MotionGroup>
              <EmptyState v-if="!list.length" title="No accounts on this device" description="Sign in once and it shows here." />
              <Button block variant="outline" tone="neutral"><template #leading><Icon name="lucide:plus" /></template>Use another account</Button>
            </div>
            <form v-else-if="!done" key="password" ref="form" class="sb-stack" novalidate aria-label="Password" @submit.prevent="submit">
              <div class="sb-stack-sm" style="justify-items: center; text-align: center">
                <Motion preset="pop" appear><Avatar :name="chosen.name" size="xl" /></Motion>
                <h1 class="sb-auth-title">{{ chosen.name }}</h1>
                <span class="sb-auth-lead" dir="ltr">{{ chosen.email }}</span>
              </div>
              <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" />
              <Button type="submit" block size="lg" :loading="busy">Sign in</Button>
              <Button block variant="ghost" tone="neutral" @click="chosen = null"><template #leading><Icon name="lucide:arrow-left" /></template>Not you?</Button>
            </form>
            <SignedIn v-else key="done" :email="email" @back="chosen = null; reset()" />
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Workspace: Story = {
  parameters: note('The clinic first: by its address or from the list of the clinics of the person.'),
  render: () => ({
    components,
    setup() {
      const mode = ref<'address' | 'list'>('address')
      const address = ref('smile')
      const workspace = ref('smile')
      const checking = ref(false)
      const found = ref<boolean | null>(null)
      const step = ref<'pick' | 'sign'>('pick')
      const check = async () => {
        checking.value = true
        found.value = null
        await wait(700)
        checking.value = false
        found.value = ['smile', 'mother', 'vision'].includes(address.value.trim())
        if (found.value) {
          step.value = 'sign'
        }
      }
      const name = computed(() => workspaces.find(w => w.value === (mode.value === 'list' ? workspace.value : address.value))?.label ?? address.value)
      return { mode, address, workspace, checking, found, step, check, workspaces, name }
    },
    template: `
      <AuthLayout variant="split" hero="facts">
        <AuthCard :boxed="false">
          <Motion preset="slide-start" mode="out-in">
            <form v-if="step === 'pick'" key="pick" class="sb-stack" novalidate aria-label="Clinic" @submit.prevent="mode === 'list' ? (step = 'sign') : check()">
              <AuthHeading icon="lucide:building-2" title="Find your clinic" lead="Every clinic has its own desk and address." />
              <Tabs v-model="mode" :items="[{ value: 'address', label: 'By address' }, { value: 'list', label: 'From my list' }]" label="How to find" />
              <Motion preset="fade" mode="out-in">
                <Field v-if="mode === 'address'" key="address" label="Address of the desk" :error="found === false ? 'No clinic has this address. Try smile, mother or vision.' : null">
                  <Input v-model="address" autocomplete="off" size="lg"><template #trailing><span style="color: var(--m-text-muted)">.momo.app</span></template></Input>
                </Field>
                <Field v-else key="list" label="Clinic"><Select v-model="workspace" :options="workspaces" searchable /></Field>
              </Motion>
              <Button type="submit" block size="lg" :loading="checking">Continue</Button>
              <p class="sb-auth-foot">Forgot the address? <Button variant="link" size="sm">Email me my clinics</Button></p>
            </form>
            <div v-else key="sign" class="sb-stack">
              <Button variant="ghost" tone="neutral" size="sm" style="justify-self: start" @click="step = 'pick'"><template #leading><Icon name="lucide:arrow-left" /></template>{{ name }}</Button>
              <SignInForm :title="'Sign in to ' + name" lead="Use the account the administrator of the clinic created for you." :sign-up="false" />
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const EmailOrPhone: Story = {
  parameters: note('One form, two ways, switched by a segmented control. The fields cross fade, the button stays in place.'),
  render: () => ({
    components,
    setup: () => ({ ...useSignIn(), way: ref('email'), phone: ref(''), demoHint }),
    template: `
      <AuthLayout variant="cover">
        <AuthCard>
          <form ref="form" class="sb-stack" novalidate aria-label="Sign in" @submit.prevent="submit">
            <AuthHeading title="Sign in" lead="With the email or the phone of your account." />
            <SegmentedControl v-model="way" block label="Sign in with" :options="[{ value: 'email', label: 'Email' }, { value: 'phone', label: 'Phone' }]" />
            <Motion preset="fade" mode="out-in">
              <Field v-if="way === 'email'" key="email" label="Email" :error="emailProblem"><Input v-model="email" type="email" autocomplete="username" /></Field>
              <Field v-else key="phone" label="Phone" hint="8 digits after +374"><Input v-model="phone" type="tel" autocomplete="tel-national"><template #leading>+374</template></Input></Field>
            </Motion>
            <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" />
            <Button type="submit" block size="lg" :loading="busy" :tone="done ? 'positive' : 'primary'">{{ done ? 'Signed in' : 'Sign in' }}</Button>
            <ProviderButtons layout="icons" :only="['google', 'microsoft', 'apple', 'yandex']" />
          </form>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Locked: Story = {
  parameters: note('Too many wrong passwords. The form waits with a countdown and offers the ways out instead of a dead end.'),
  render: () => ({
    components,
    setup() {
      const { left, start } = useCountdown(45)
      const clock = computed(() => `0:${String(Math.max(left.value, 0)).padStart(2, '0')}`)
      return { left, start, clock, ...useSignIn(), demoHint }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <form ref="form" class="sb-stack" novalidate aria-label="Sign in" @submit.prevent="submit">
            <AuthHeading title="Sign in" />
            <Motion preset="unfold" mode="out-in">
              <Alert v-if="left > 0" key="locked" tone="warning" title="Sign in paused">
                5 wrong passwords in a row. Try again in <strong dir="ltr">{{ clock }}</strong> or reset the password now.
                <template #actions><Button size="sm" variant="outline" tone="neutral">Reset the password</Button></template>
              </Alert>
              <Alert v-else key="open" tone="positive" title="You can try again" dismissible>Check the language of the keyboard before typing.</Alert>
            </Motion>
            <Progress v-if="left > 0" :value="(45 - left) / 45 * 100" size="sm" tone="warning" label="Time until the next try" />
            <Field label="Email"><Input v-model="email" type="email" autocomplete="username" :disabled="left > 0" /></Field>
            <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" :disabled="left > 0" />
            <Button type="submit" block size="lg" :loading="busy" :disabled="left > 0">Sign in</Button>
            <Button variant="link" size="sm" @click="start">Lock again</Button>
          </form>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const SessionExpired: Story = {
  parameters: note('The session ends while the operator works. The desk stays behind a dialog, the password brings it back without losing the form.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const open = ref(true)
      const flow = useSignIn({ email: 'anna@smile.am', onSuccess: () => (open.value = false) })
      const leave = () => {
        open.value = false
        toast.info('Signed out', { description: 'The draft of the visit is saved on this device.' })
      }
      return { open, leave, ...flow, demoHint }
    },
    template: `
      <div style="min-height: 100vh; padding: 2rem; background: var(--m-surface-canvas)">
        <div class="sb-stack" style="max-width: 48rem" aria-hidden="true" inert>
          <Skeleton height="2rem" width="40%" />
          <Panel title="New visit" :level="2"><div class="sb-stack"><Skeleton :lines="3" /><Skeleton height="8rem" /></div></Panel>
        </div>
        <div class="sb-row" style="position: fixed; inset-block-end: 2rem; inset-inline-start: 2rem"><Button @click="open = true">Expire the session</Button></div>
        <Dialog v-model:open="open" size="sm" :dismissible="false" :closable="false" title="Your session ended" description="For safety the desk locks after 30 minutes without actions. Your unsaved visit is kept.">
          <form ref="form" class="sb-stack" novalidate aria-label="Unlock" @submit.prevent="submit">
            <div class="sb-row"><Avatar name="Anna Hovhannisyan" /><div><strong>Anna Hovhannisyan</strong><div class="sb-caption" dir="ltr">anna@smile.am</div></div></div>
            <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" />
          </form>
          <template #footer>
            <Button variant="ghost" tone="neutral" @click="leave">Sign out</Button>
            <Button :loading="busy" @click="submit">Continue working</Button>
          </template>
        </Dialog>
      </div>`,
  }),
}

export const QuickPin: Story = {
  parameters: note('A shared tablet of the reception unlocks with a short PIN of the person. The pad works with a pointer and with the keyboard.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const pin = ref('')
      const busy = ref(false)
      const error = ref<string | null>(null)
      const who = ref(accounts[0]!)
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const check = async () => {
        busy.value = true
        await wait(600)
        busy.value = false
        if (pin.value === '0000') {
          error.value = 'Wrong PIN'
          pin.value = ''
          shake()
          return
        }
        toast.success(`Unlocked for ${who.value.name}`)
        pin.value = ''
      }
      const press = (key: string) => {
        error.value = null
        if (key === 'back') {
          pin.value = pin.value.slice(0, -1)
          return
        }
        if (pin.value.length < 4) {
          pin.value += key
          if (pin.value.length === 4) {
            void check()
          }
        }
      }
      return { pin, busy, error, who, box, press, check, accounts, keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9'] }
    },
    template: `
      <ThemeScope scheme="dark" primary="indigo" as="div" style="min-height: 100vh; display: grid; place-items: center; padding: 2rem; background: var(--m-surface-canvas); color: var(--m-text-default); font-family: var(--m-font-sans)">
        <main class="sb-stack" style="width: min(20rem, 100%); justify-items: center; text-align: center">
          <Motion preset="fade" mode="out-in"><Avatar :key="who.id" :name="who.name" size="xl" /></Motion>
          <h1 class="sb-auth-title" style="font-size: var(--m-font-size-xl)">{{ who.name }}</h1>
          <div ref="box" style="display: grid; gap: .5rem; justify-items: center">
            <PinInput v-model="pin" :length="4" mask label="PIN" :invalid="Boolean(error)" :disabled="busy" @complete="check" />
            <span role="alert" style="min-height: 1.25rem; color: var(--m-negative-text); font-size: var(--m-font-size-sm)">{{ error }}</span>
          </div>
          <div style="display: grid; grid-template-columns: repeat(3, 4rem); gap: .75rem">
            <Button v-for="key in keys" :key="key" size="lg" variant="soft" tone="neutral" style="height: 4rem; border-radius: 50%; font-size: var(--m-font-size-xl)" @click="press(key)">{{ key }}</Button>
            <span />
            <Button size="lg" variant="soft" tone="neutral" style="height: 4rem; border-radius: 50%; font-size: var(--m-font-size-xl)" @click="press('0')">0</Button>
            <Button size="lg" variant="ghost" tone="neutral" square style="height: 4rem; width: 4rem" aria-label="Delete the last digit" @click="press('back')"><Icon name="lucide:arrow-left" /></Button>
          </div>
          <div class="sb-row" style="justify-content: center">
            <Button v-for="account in accounts.filter(a => a.id !== who.id)" :key="account.id" size="sm" variant="ghost" tone="neutral" @click="who = account; pin = ''"><template #leading><Avatar :name="account.name" size="sm" /></template>{{ account.name.split(' ')[0] }}</Button>
          </div>
        </main>
      </ThemeScope>`,
  }),
}

export const InDialog: Story = {
  parameters: note('Sign in without leaving the page: from the header of a public schedule, for example.'),
  render: () => ({
    components,
    setup: () => ({ open: ref(false) }),
    template: `
      <div style="min-height: 100vh; background: var(--m-surface-canvas)">
        <header class="sb-auth-between" style="padding: 1rem 1.5rem; background: var(--m-surface-base); border-block-end: var(--m-border-width) solid var(--m-border-subtle)">
          <AuthBrand />
          <div class="sb-row"><Button variant="ghost" tone="neutral">Schedule</Button><Button variant="ghost" tone="neutral">Prices</Button><Button @click="open = true"><template #leading><Icon name="lucide:log-in" /></template>Sign in</Button></div>
        </header>
        <main style="padding: 3rem 1.5rem; max-width: 40rem">
          <h1 v-reveal="{ split: 'words' }" class="sb-auth-title">Book a visit in Smile Dental</h1>
          <p v-reveal="'fade-up'" class="sb-auth-lead">Pick a doctor and a time. Patients with an account see their visits and pay online.</p>
        </main>
        <Dialog v-model:open="open" size="sm" title="Sign in to Momo Desk">
          <SignInForm title="Welcome back" lead="Patients and staff use the same account." providers provider-layout="grid" :providers-first="false" size="md" />
        </Dialog>
      </div>`,
  }),
}

export const Compact: Story = {
  parameters: note('Dense: `Defaults` gives every control the small size and the theme scope makes the rows tighter. Good for a panel inside an app.'),
  render: () => ({
    components,
    template: `
      <ThemeScope density="compact" as="div">
        <Defaults :values="{ Button: { size: 'sm' }, Input: { size: 'sm' } }">
          <AuthLayout variant="centered" :top="false">
            <AuthCard style="width: min(20rem, 100%)"><SignInForm size="sm" title="Admin console" lead="Staff only" :sign-up="false" /></AuthCard>
          </AuthLayout>
        </Defaults>
      </ThemeScope>`,
  }),
}

export const Branded: Story = {
  parameters: note('The page of one clinic in its colours: `ThemeScope` with a dark scheme and a primary of the brand, without CSS of its own.'),
  render: () => ({
    components,
    template: `
      <ThemeScope scheme="dark" primary="violet" surface="slate" as="div">
        <AuthLayout variant="split" hero="facts"><AuthCard :boxed="false"><SignInForm providers provider-layout="icons" passkey /></AuthCard></AuthLayout>
      </ThemeScope>`,
  }),
}

export const AcrossPresets: Story = {
  parameters: note('The same form in every design language of Momo. Shape, surfaces and motion change, the markup stays.'),
  render: () => ({
    components,
    setup: () => ({ list: Object.entries(presets) }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(22rem, 1fr)); gap: 1.5rem; padding: 1.5rem; background: var(--m-surface-canvas)">
        <ThemeScope v-for="[name, preset] in list" :key="name" :preset="preset" as="section" :aria-label="name" style="display: grid; gap: .75rem; padding: 1.5rem; border-radius: var(--m-panel-radius); background: var(--m-surface-canvas); color: var(--m-text-default); font-family: var(--m-font-sans)">
          <span class="sb-code">{{ name }}</span>
          <AuthCard><SignInForm :title="'Sign in'" lead="" :sign-up="false" size="md" /></AuthCard>
        </ThemeScope>
      </div>`,
  }),
}
