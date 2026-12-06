import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { parts, passwordIsStrong, useCountdown, useShake, wait } from './blocks.ts'
import { emailError } from './flows.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Recovery',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

type Story = StoryObj

const components = parts

function useNewPassword() {
  const toast = useToast()
  const password = ref('')
  const repeat = ref('')
  const signOutAll = ref(true)
  const touched = ref(false)
  const busy = ref(false)
  const done = ref(false)
  const box = ref<HTMLElement | null>(null)
  const shake = useShake(box)
  const strong = computed(() => passwordIsStrong(password.value))
  const errors = computed(() => ({
    password: touched.value && !strong.value ? 'The password needs all four rules' : null,
    repeat: touched.value && repeat.value !== password.value ? 'The passwords differ' : null,
  }))
  const submit = async () => {
    touched.value = true
    if (errors.value.password || errors.value.repeat) {
      shake()
      return
    }
    busy.value = true
    await wait(1000)
    busy.value = false
    done.value = true
    toast.success('Password changed')
  }
  return { password, repeat, signOutAll, busy, done, box, errors, submit }
}

export const ForgotPassword: Story = {
  parameters: note('The email, then a letter. The answer is the same for any email, so nobody learns who has an account.'),
  render: () => ({
    components,
    setup() {
      const email = ref('anna@smile.am')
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
        await wait(900)
        busy.value = false
        sent.value = true
      }
      return { email, sent, busy, problem, box, send }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="flip-y" mode="out-in">
            <form v-if="!sent" key="ask" ref="box" class="sb-stack" novalidate @submit.prevent="send">
              <AuthHeading icon="lucide:key-round" title="Forgot the password?" lead="Type the email of the account. We send a link to set a new one." />
              <Field label="Email" :error="problem"><Input v-model="email" type="email" autocomplete="username" size="lg"><template #leading><Icon name="lucide:mail" /></template></Input></Field>
              <Button type="submit" block size="lg" :loading="busy">Send the link</Button>
              <Button block variant="ghost" tone="neutral"><template #leading><Icon name="lucide:arrow-left" /></template>Back to sign in</Button>
            </form>
            <div v-else key="sent" class="sb-stack">
              <AuthHeading icon="lucide:mail" pulse center title="Check your email">If <strong>{{ email }}</strong> has an account, a link is already there. It works for an hour.</AuthHeading>
              <Accordion variant="plain" :items="[{ value: 'spam', title: 'Nothing in the inbox?', content: 'Look in Spam and Promotions. Letters come from no-reply@momo.app. Corporate mail can hold letters for up to 10 minutes.' }, { value: 'email', title: 'Not sure which email?', content: 'Ask the administrator of the clinic. They see the emails of all staff in the settings.' }]" />
              <ResendTimer label="Send again" :seconds="45" />
              <Button block variant="outline" tone="neutral" @click="sent = false">Use another email</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const ResetPassword: Story = {
  parameters: note('The page from the link: a new password with its rules filling as you type, a repeat, and signing out the other devices.'),
  render: () => ({
    components,
    setup: useNewPassword,
    template: `
      <AuthLayout variant="split" hero="plain">
        <AuthCard :boxed="false">
          <Motion preset="blur-up" mode="out-in">
            <form v-if="!done" key="form" ref="box" class="sb-stack" novalidate @submit.prevent="submit">
              <AuthHeading title="Set a new password">For <strong dir="ltr">anna@smile.am</strong></AuthHeading>
              <PasswordField v-model="password" label="New password" :error="errors.password" autocomplete="new-password" meter rules required />
              <PasswordField v-model="repeat" label="Repeat the password" :error="errors.repeat" autocomplete="new-password" required />
              <Switch v-model="signOutAll" label="Sign out on all other devices" />
              <Button type="submit" block size="lg" :loading="busy">Change the password</Button>
            </form>
            <div v-else key="done" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" title="Password changed" :lead="signOutAll ? 'Other devices are signed out. Sign in with the new password.' : 'Sign in with the new password.'" />
              <Button v-magnetic block size="lg"><template #leading><Icon name="lucide:log-in" /></template>Sign in</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const LinkExpired: Story = {
  parameters: note('An old or used link. One button sends a fresh one to the same email.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const busy = ref(false)
      const sent = ref(false)
      const send = async () => {
        busy.value = true
        await wait(800)
        busy.value = false
        sent.value = true
        toast.success('A new link is on the way')
      }
      return { busy, sent, send }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <AuthHeading icon="lucide:link" tone="warning" center title="This link no longer works" lead="Links to reset a password work for one hour and only once. This one was opened at 09:12." />
          <Button block size="lg" :loading="busy" :disabled="sent" @click="send"><template #leading><Icon :name="sent ? 'lucide:check' : 'lucide:refresh-cw'" /></template>{{ sent ? 'Sent to a•••@smile.am' : 'Send a new link' }}</Button>
          <Button block variant="ghost" tone="neutral">Back to sign in</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const ChangePassword: Story = {
  parameters: note('Inside the app: the current password, then the new one. The panel saves without leaving the page.'),
  render: () => ({
    components,
    setup: () => ({ ...useNewPassword(), current: ref('') }),
    template: `
      <div style="padding: 2rem; min-height: 100vh; background: var(--m-surface-canvas)">
        <h1 class="sb-auth-title" style="margin-block-end: 1.5rem">Password</h1>
        <Panel title="Change the password" description="Last changed 4 months ago" :level="2" style="max-width: 36rem">
          <form ref="box" class="sb-stack" novalidate @submit.prevent="submit">
            <PasswordField v-model="current" label="Current password" />
            <PasswordField v-model="password" label="New password" :error="errors.password" autocomplete="new-password" meter rules />
            <PasswordField v-model="repeat" label="Repeat the new password" :error="errors.repeat" autocomplete="new-password" />
            <Checkbox v-model="signOutAll" label="Sign out on all other devices" />
          </form>
          <template #footer>
            <Motion preset="fade" mode="out-in"><Badge v-if="done" key="ok" tone="positive" dot>Saved</Badge><span v-else key="no" /></Motion>
            <Button :loading="busy" @click="submit">Save</Button>
          </template>
        </Panel>
      </div>`,
  }),
}

export const AccountRecovery: Story = {
  parameters: note('Lost the password and the phone. Steps prove who the person is; the request goes to the administrator with a waiting period against attackers.'),
  render: () => ({
    components,
    setup() {
      const step = ref(0)
      const back = ref(false)
      const busy = ref(false)
      const proof = ref('admin')
      const go = (to: number) => {
        back.value = to < step.value
        step.value = to
      }
      const send = async () => {
        busy.value = true
        await wait(1100)
        busy.value = false
        go(3)
      }
      return { step, back, busy, proof, go, send }
    },
    template: `
      <AuthLayout variant="cover">
        <AuthCard wide>
          <AuthHeading icon="lucide:shield" title="Recover the account" lead="For when the password, the phone and the codes are all gone." />
          <Stepper v-if="step < 3" :model-value="step" :steps="[{ title: 'Account' }, { title: 'Proof' }, { title: 'Contact' }]" label="Steps" />
          <Motion :preset="back ? 'slide-end' : 'slide-start'" mode="out-in">
            <form v-if="step === 0" key="0" class="sb-stack" novalidate @submit.prevent="go(1)">
              <Field label="Email of the account"><Input type="email" autocomplete="username" model-value="anna@smile.am" /></Field>
              <Field label="Clinic"><Input model-value="Smile Dental" autocomplete="organization" /></Field>
              <div class="sb-auth-between"><span /><Button type="submit">Next<template #trailing><Icon name="lucide:arrow-right" /></template></Button></div>
            </form>
            <div v-else-if="step === 1" key="1" class="sb-stack">
              <RadioGroup v-model="proof" label="How to prove it is you" :options="[{ value: 'admin', label: 'The administrator confirms', description: 'Fast if they are at work today' }, { value: 'id', label: 'A photo of the passport', description: 'Checked by Momo support within a day' }, { value: 'old', label: 'An old password and the date of sign up', description: 'If you remember them' }]" />
              <Motion preset="unfold" mode="out-in">
                <Alert v-if="proof === 'id'" key="id" tone="info" title="Only the photo page">We delete the photo after the check.</Alert>
                <span v-else key="none" />
              </Motion>
              <div class="sb-auth-between"><Button variant="ghost" tone="neutral" @click="go(0)"><template #leading><Icon name="lucide:arrow-left" /></template>Back</Button><Button @click="go(2)">Next<template #trailing><Icon name="lucide:arrow-right" /></template></Button></div>
            </div>
            <form v-else-if="step === 2" key="2" class="sb-stack" novalidate @submit.prevent="send">
              <Field label="Email we can reach you at" hint="Not the lost one"><Input type="email" autocomplete="email" /></Field>
              <Field label="What happened?" optional><Textarea autosize :rows="3" /></Field>
              <Alert tone="warning" title="A waiting period of 48 hours">To stop attackers, the account changes only after two days. The owner of the account gets a letter and can cancel.</Alert>
              <div class="sb-auth-between"><Button variant="ghost" tone="neutral" @click="go(1)"><template #leading><Icon name="lucide:arrow-left" /></template>Back</Button><Button type="submit" :loading="busy">Send the request</Button></div>
            </form>
            <div v-else key="3" class="sb-stack">
              <AuthHeading icon="lucide:clock" tone="info" center title="Request number 4821" lead="We write at every step." />
              <Timeline :items="[{ id: 1, title: 'Request received', time: 'Now', tone: 'positive' }, { id: 2, title: 'Check by the administrator', time: 'Today', tone: 'info' }, { id: 3, title: 'Waiting period ends', time: '8 November, 10:42' }, { id: 4, title: 'New password and second factor', time: 'After that' }]" />
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const ConfirmEmailChange: Story = {
  parameters: note('The person changed the email: the old address gets a cancel link, the new one a confirm link. The page of the confirm link.'),
  render: () => ({
    components,
    setup() {
      const state = ref<'ask' | 'done' | 'cancel'>('ask')
      return { state }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-scale" mode="out-in">
            <div v-if="state === 'ask'" key="ask" class="sb-stack">
              <AuthHeading icon="lucide:mail" center title="Confirm the new email" />
              <DescriptionList layout="inline" :columns="1" :items="[{ key: 'from', label: 'From', value: 'anna@smile.am', ltr: true }, { key: 'to', label: 'To', value: 'anna.h@smile.am', ltr: true }, { key: 'when', label: 'Asked', value: 'Today, 09:40, Chrome on Windows' }]" />
              <Button block size="lg" @click="state = 'done'">Confirm</Button>
              <Button block variant="ghost" tone="negative" @click="state = 'cancel'">I did not ask for this</Button>
            </div>
            <div v-else-if="state === 'done'" key="done" class="sb-stack"><AuthHeading icon="lucide:circle-check" tone="positive" center title="Email changed" lead="Sign in with anna.h@smile.am from now on." /></div>
            <div v-else key="cancel" class="sb-stack">
              <AuthHeading icon="lucide:shield" tone="negative" center title="Change cancelled" lead="Somebody else may know your password. Change it now and check the devices." />
              <Button block tone="negative">Change the password</Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const UnlockByEmail: Story = {
  parameters: note('The account locked itself after strange tries. A letter unlocks it; the page shows the attempts so the person can judge.'),
  render: () => ({
    components,
    setup() {
      const { left } = useCountdown(20)
      return { left }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard wide>
          <AuthHeading icon="lucide:lock" tone="negative" title="We locked the account" lead="12 wrong passwords in 5 minutes from places you have not used." />
          <MotionGroup tag="ul" preset="fade-start" :stagger="0.08" appear class="sb-auth-list" aria-label="Attempts">
            <li v-for="a in [{ id: 1, where: 'Frankfurt, Germany', how: 'Firefox on Linux', when: '10:31' }, { id: 2, where: 'Frankfurt, Germany', how: 'Firefox on Linux', when: '10:33' }, { id: 3, where: 'Tbilisi, Georgia', how: 'curl', when: '10:35' }]" :key="a.id">
              <Icon name="lucide:triangle-alert" style="color: var(--m-negative-text)" />
              <span class="sb-auth-list__text"><strong>{{ a.where }}</strong><small>{{ a.how }}</small></span>
              <span class="sb-caption">{{ a.when }}</span>
            </li>
          </MotionGroup>
          <Alert tone="info" title="We sent a letter to a•••@smile.am">The link in it unlocks the account and asks for a new password.</Alert>
          <Button block size="lg" :disabled="left > 0">{{ left > 0 ? 'Send the letter again in ' + left + ' s' : 'Send the letter again' }}</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}
