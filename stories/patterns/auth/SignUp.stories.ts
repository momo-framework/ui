import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, reactive, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { parts, passwordIsStrong, useShake, wait } from './blocks.ts'
import { emailError } from './flows.ts'
import { SignedIn } from './forms.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Sign up',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

type Story = StoryObj

const components = { ...parts, SignedIn }

function useSignUp() {
  const toast = useToast()
  const form = reactive({ name: '', email: '', password: '', terms: false, news: true })
  const touched = ref(false)
  const busy = ref(false)
  const done = ref(false)
  const box = ref<HTMLElement | null>(null)
  const shake = useShake(box)
  const errors = computed(() => (touched.value
    ? {
        name: form.name.trim() === '' ? 'Enter your name as patients see it' : null,
        email: emailError(form.email),
        password: passwordIsStrong(form.password) ? null : 'The password needs all four rules below',
        terms: form.terms ? null : 'Accept the terms to continue',
      }
    : { name: null, email: null, password: null, terms: null }))
  const submit = async () => {
    touched.value = true
    if (Object.values(errors.value).some(Boolean)) {
      shake()
      return
    }
    busy.value = true
    await wait(1000)
    busy.value = false
    done.value = true
    toast.success('Account created', { description: 'Check the email to confirm it.' })
  }
  return { form, errors, busy, done, box, submit }
}

const signUpForm = `
  <form ref="box" class="sb-stack" novalidate @submit.prevent="submit">
    <AuthHeading title="Create your clinic" lead="Free for 14 days. No card needed." />
    <ProviderButtons layout="grid" verb="Sign up with" />
    <Divider align="center">or with email</Divider>
    <Grid :columns="2" gap="md" min="11rem">
      <Field label="Full name" :error="errors.name" required><Input v-model="form.name" autocomplete="name"><template #leading><Icon name="lucide:user" /></template></Input></Field>
      <Field label="Work email" :error="errors.email" required><Input v-model="form.email" type="email" autocomplete="email"><template #leading><Icon name="lucide:mail" /></template></Input></Field>
    </Grid>
    <PasswordField v-model="form.password" :error="errors.password" autocomplete="new-password" meter rules required />
    <div class="sb-stack-sm">
      <Checkbox v-model="form.terms" :invalid="Boolean(errors.terms)" label="I accept the terms of service and the privacy policy" />
      <Checkbox v-model="form.news" label="Send me news of the product, once a month" />
      <Motion preset="fade-down"><span v-if="errors.terms" role="alert" style="color: var(--m-negative-text); font-size: var(--m-font-size-sm)">{{ errors.terms }}</span></Motion>
    </div>
    <Button type="submit" block size="lg" :loading="busy">Create account</Button>
    <p class="sb-auth-foot">Already have an account? <Button variant="link" size="sm">Sign in</Button></p>
  </form>`

const verifyState = `
  <div class="sb-stack">
    <AuthHeading icon="lucide:mail" pulse center title="Confirm your email">We sent a code to <strong>{{ form.email }}</strong></AuthHeading>
    <CodeForm label="Code from the email" type="alphanumeric" resend submit="Confirm" @verified="verified = true" />
    <Motion preset="unfold"><Alert v-if="verified" tone="positive" title="Email confirmed">The desk of your clinic is ready.</Alert></Motion>
  </div>`

export const Simple: Story = {
  parameters: note('One page: name, email, a password with its strength and rules, the terms. Empty fields say what to type, the form shakes once.'),
  render: () => ({
    components,
    setup: () => ({ ...useSignUp(), verified: ref(false) }),
    template: `
      <AuthLayout variant="centered">
        <AuthCard wide>
          <Motion preset="blur-up" mode="out-in">
            <div v-if="!done" key="form">${signUpForm}</div>
            <div v-else key="verify">${verifyState}</div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Split: Story = {
  parameters: note('Sign up next to the story of the product.'),
  render: () => ({
    components,
    setup: () => ({ ...useSignUp(), verified: ref(false) }),
    template: `
      <AuthLayout variant="split" hero="facts" reverse>
        <AuthCard :boxed="false" wide preset="fade-start">
          <Motion preset="slide-start" mode="out-in">
            <div v-if="!done" key="form">${signUpForm}</div>
            <div v-else key="verify">${verifyState}</div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Wizard: Story = {
  parameters: note('Four steps with a stepper: the account, the clinic, the team, the plan. Each step checks its own fields, steps slide in the direction of travel, the summary plays item by item.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const step = ref(0)
      const back = ref(false)
      const busy = ref(false)
      const finished = ref(false)
      const box = ref<HTMLElement | null>(null)
      const shake = useShake(box)
      const data = reactive({
        name: 'Anna Hovhannisyan',
        email: 'anna@smile.am',
        password: '',
        clinic: 'Smile Dental',
        address: 'smile',
        kind: 'dental',
        branches: 1,
        chairs: 4,
        invite: '',
        team: ['armen@smile.am'] as string[],
        role: 'operator',
        plan: 'team',
        billing: 'year',
      })
      const steps = [
        { title: 'Account', description: 'You' },
        { title: 'Clinic', description: 'Name and size' },
        { title: 'Team', description: 'Optional' },
        { title: 'Plan', description: '14 days free' },
      ]
      const checks: (() => Record<string, string | null>)[] = [
        () => ({ name: data.name ? null : 'Enter your name', email: emailError(data.email), password: passwordIsStrong(data.password) ? null : 'Follow the four rules' }),
        () => ({ clinic: data.clinic ? null : 'Enter the name of the clinic', address: /^[a-z0-9-]{3,}$/.test(data.address) ? null : 'Latin letters, digits and dashes, 3 or more' }),
      ]
      const problems = computed<Record<string, string | null>>(() => checks[step.value]?.() ?? {})
      const touched = ref(false)
      const shown = computed<Record<string, string | null>>(() => (touched.value ? problems.value : {}))
      const next = async () => {
        touched.value = true
        if (Object.values(problems.value).some(Boolean)) {
          shake()
          return
        }
        touched.value = false
        back.value = false
        if (step.value < steps.length - 1) {
          step.value += 1
          return
        }
        busy.value = true
        await wait(1200)
        busy.value = false
        finished.value = true
        toast.success('Smile Dental is ready')
      }
      const prev = () => {
        back.value = true
        step.value -= 1
      }
      const addMember = () => {
        const email = data.invite.trim()
        if (!emailError(email) && !data.team.includes(email)) {
          data.team.push(email)
          data.invite = ''
        }
      }
      const plans = [
        { value: 'solo', label: 'Solo', description: 'One doctor, one chair', month: 9000 },
        { value: 'team', label: 'Team', description: 'Up to 10 staff, SMS reminders', month: 24000 },
        { value: 'network', label: 'Network', description: 'Branches, reports of the owner, API', month: 59000 },
      ]
      const price = (month: number) => (data.billing === 'year' ? Math.round(month * 0.8) : month).toLocaleString('en')
      const summary = computed(() => [
        { key: 'owner', label: 'Owner', value: `${data.name}, ${data.email}` },
        { key: 'clinic', label: 'Clinic', value: `${data.clinic}, ${data.branches} branch, ${data.chairs} chairs` },
        { key: 'address', label: 'Address', value: `${data.address}.momo.app`, ltr: true },
        { key: 'team', label: 'Invitations', value: data.team.length ? data.team.join(', ') : null },
        { key: 'plan', label: 'Plan', value: `${plans.find(p => p.value === data.plan)?.label}, paid ${data.billing === 'year' ? 'yearly' : 'monthly'}` },
      ])
      return { step, back, busy, finished, box, data, steps, shown, next, prev, addMember, plans, price, summary }
    },
    template: `
      <AuthLayout variant="cover">
        <AuthCard wide style="width: min(44rem, 100%)">
          <Motion preset="blur-up" mode="out-in">
            <div v-if="!finished" key="wizard" class="sb-stack">
              <AuthHeading title="Set up your clinic" lead="Four short steps. You can change everything later in the settings." />
              <Stepper v-model="step" :steps="steps" label="Set up steps" />
              <Progress :value="(step + 1) / steps.length * 100" size="sm" :label="'Step ' + (step + 1) + ' of ' + steps.length" />
              <form ref="box" novalidate @submit.prevent="next">
                <Motion :preset="back ? 'slide-end' : 'slide-start'" mode="out-in">
                  <div v-if="step === 0" key="0" class="sb-stack">
                    <Field label="Full name" :error="shown.name" required><Input v-model="data.name" autocomplete="name" /></Field>
                    <Field label="Work email" :error="shown.email" required><Input v-model="data.email" type="email" autocomplete="email" /></Field>
                    <PasswordField v-model="data.password" :error="shown.password" autocomplete="new-password" meter rules required />
                  </div>
                  <div v-else-if="step === 1" key="1" class="sb-stack">
                    <Field label="Name of the clinic" :error="shown.clinic" required><Input v-model="data.clinic" autocomplete="organization"><template #leading><Icon name="lucide:building-2" /></template></Input></Field>
                    <Field label="Address of the desk" :error="shown.address" hint="Staff open the desk at this address"><Input v-model="data.address"><template #trailing><span style="color: var(--m-text-muted)">.momo.app</span></template></Input></Field>
                    <Field label="Kind of clinic"><RadioGroup v-model="data.kind" orientation="horizontal" :options="[{ value: 'dental', label: 'Dental' }, { value: 'general', label: 'General' }, { value: 'beauty', label: 'Beauty' }, { value: 'vet', label: 'Veterinary' }]" /></Field>
                    <Grid :columns="2" gap="md">
                      <Field label="Branches"><NumberInput v-model="data.branches" :min="1" :max="50" /></Field>
                      <Field label="Chairs or rooms"><Slider v-model="data.chairs" :min="1" :max="30" /></Field>
                    </Grid>
                  </div>
                  <div v-else-if="step === 2" key="2" class="sb-stack">
                    <Alert tone="info" title="Optional step">Invite now or later from the settings. They get an email with a link.</Alert>
                    <div class="sb-row" style="align-items: end; flex-wrap: nowrap">
                      <Field label="Email of a colleague" style="flex: 1"><Input v-model="data.invite" type="email" autocomplete="off" @keydown.enter.prevent="addMember" /></Field>
                      <Field label="Role" style="width: 10rem"><Select v-model="data.role" :options="[{ value: 'operator', label: 'Operator' }, { value: 'doctor', label: 'Doctor' }, { value: 'admin', label: 'Administrator' }]" /></Field>
                      <Button variant="outline" tone="neutral" @click="addMember"><template #leading><Icon name="lucide:plus" /></template>Add</Button>
                    </div>
                    <MotionGroup tag="div" preset="pop" class="sb-row" style="min-height: 2rem">
                      <Tag v-for="member in data.team" :key="member" tone="primary" removable @remove="data.team = data.team.filter(m => m !== member)"><template #leading><Avatar :name="member" size="sm" /></template>{{ member }}</Tag>
                    </MotionGroup>
                  </div>
                  <div v-else key="3" class="sb-stack">
                    <SegmentedControl v-model="data.billing" label="Billing" :options="[{ value: 'month', label: 'Monthly' }, { value: 'year', label: 'Yearly, save 20%' }]" />
                    <RadioGroup v-model="data.plan" :options="plans" label="Plan">
                      <template #option="{ option, checked }">
                        <span class="sb-auth-between" style="flex: 1; gap: 1rem">
                          <span style="display: grid"><strong>{{ option.label }}</strong><small style="color: var(--m-text-muted)">{{ option.description }}</small></span>
                          <Motion preset="fade-up" mode="out-in"><strong :key="data.billing" dir="ltr">{{ price(option.month) }} AMD</strong></Motion>
                        </span>
                      </template>
                    </RadioGroup>
                    <Divider>Summary</Divider>
                    <DescriptionList :columns="1" layout="inline" :items="summary" />
                  </div>
                </Motion>
                <div class="sb-auth-between" style="margin-block-start: var(--m-space-xl)">
                  <Button v-if="step > 0" variant="ghost" tone="neutral" @click="prev"><template #leading><Icon name="lucide:arrow-left" /></template>Back</Button>
                  <span v-else />
                  <div class="sb-row">
                    <Button v-if="step === 2" variant="ghost" tone="neutral" @click="next">Skip</Button>
                    <Button type="submit" :loading="busy">{{ step === steps.length - 1 ? 'Create the clinic' : 'Continue' }}<template v-if="step < steps.length - 1" #trailing><Icon name="lucide:arrow-right" /></template></Button>
                  </div>
                </div>
              </form>
            </div>
            <div v-else key="done" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" center :title="data.clinic + ' is ready'" lead="Here is what we set up for you." />
              <MotionGroup tag="ul" preset="fade-start" :stagger="0.12" appear class="sb-auth-list" aria-label="Done">
                <li v-for="item in ['Desk at ' + data.address + '.momo.app', data.chairs + ' chairs in the schedule', data.team.length + ' invitations sent', '14 days of the ' + data.plan + ' plan']" :key="item"><Icon name="lucide:circle-check" style="color: var(--m-positive-text)" /><span>{{ item }}</span></li>
              </MotionGroup>
              <Button v-magnetic block size="lg">Open the desk<template #trailing><Icon name="lucide:arrow-right" /></template></Button>
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Invitation: Story = {
  parameters: note('A person opens the link from an invitation. The clinic, the role and who invited are shown; only the name and a password are left.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const name = ref('')
      const password = ref('')
      const busy = ref(false)
      const state = ref<'open' | 'declined' | 'accepted'>('open')
      const accept = async () => {
        busy.value = true
        await wait(900)
        busy.value = false
        state.value = 'accepted'
        toast.success('Welcome to Smile Dental')
      }
      return { name, password, busy, state, accept }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <Motion preset="blur-up" mode="out-in">
            <form v-if="state === 'open'" key="open" class="sb-stack" novalidate @submit.prevent="accept">
              <div class="sb-stack-sm" style="justify-items: center; text-align: center">
                <div class="sb-row" style="gap: 0"><Avatar name="Anna Hovhannisyan" size="lg" /><Avatar name="Smile Dental" size="lg" style="margin-inline-start: -.75rem; box-shadow: 0 0 0 3px var(--m-surface-base)" /></div>
                <h1 class="sb-auth-title">Join Smile Dental</h1>
                <p class="sb-auth-lead">Anna Hovhannisyan invited <strong dir="ltr">armen@smile.am</strong> as</p>
                <div class="sb-row"><Badge tone="primary">Doctor</Badge><Badge tone="neutral">Branch on Abovyan</Badge></div>
              </div>
              <Field label="Your name" required><Input v-model="name" autocomplete="name" /></Field>
              <PasswordField v-model="password" autocomplete="new-password" meter required />
              <Button type="submit" block size="lg" :loading="busy">Accept and join</Button>
              <Button block variant="ghost" tone="neutral" @click="state = 'declined'">Decline</Button>
              <p class="sb-auth-legal">The invitation works until 13 November. It was sent to this email only.</p>
            </form>
            <EmptyState v-else-if="state === 'declined'" key="declined" title="Invitation declined" description="We told Anna. If it was a mistake, ask for a new invitation.">
              <template #actions><Button variant="outline" tone="neutral" @click="state = 'open'">Undo</Button></template>
            </EmptyState>
            <SignedIn v-else key="accepted" email="armen@smile.am" @back="state = 'open'" />
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const InvitationExpired: Story = {
  parameters: note('An old link. The page says why and what to do, the button asks the inviter again.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const asked = ref(false)
      const ask = async () => {
        asked.value = true
        toast.success('Request sent to Anna Hovhannisyan')
      }
      return { asked, ask }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard>
          <AuthHeading icon="lucide:clock" tone="warning" center title="This invitation expired">The link to Smile Dental worked for 7 days, until 30 October.</AuthHeading>
          <Button block size="lg" :disabled="asked" @click="ask"><template #leading><Icon :name="asked ? 'lucide:check' : 'lucide:refresh-cw'" /></template>{{ asked ? 'Request sent' : 'Ask for a new invitation' }}</Button>
          <Button block variant="ghost" tone="neutral">Sign in with another account</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const VerifyEmail: Story = {
  parameters: note('After sign up: a code from the email or a click on the link. The page notices the link was opened in another tab.'),
  render: () => ({
    components,
    setup() {
      const verified = ref(false)
      const elsewhere = ref(false)
      setTimeout(() => (elsewhere.value = true), 6000)
      return { verified, elsewhere, form: { email: 'anna@smile.am' } }
    },
    template: `
      <AuthLayout variant="cover">
        <AuthCard>
          <Motion preset="zoom-in" mode="out-in">
            <div v-if="!verified && !elsewhere" key="wait">${verifyState}</div>
            <div v-else key="ok" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" center title="Email confirmed" :lead="elsewhere && !verified ? 'You opened the link in another tab. This one can continue.' : 'Thank you. Let us finish the profile.'" />
              <Button block size="lg">Continue<template #trailing><Icon name="lucide:arrow-right" /></template></Button>
            </div>
          </Motion>
          <Button variant="link" size="sm" style="justify-self: center">Wrong email? Change it</Button>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const Onboarding: Story = {
  parameters: note('The first visit after sign up: a photo, the language, the time zone and how to be reminded. The preview card follows the form live.'),
  render: () => ({
    components,
    setup() {
      const toast = useToast()
      const profile = reactive({ name: 'Armen Sahakyan', title: 'Dentist', language: 'en', zone: 'yerevan', sms: true, email: false, digest: true, specialties: ['implants'] as string[] })
      const busy = ref(false)
      const save = async () => {
        busy.value = true
        await wait(800)
        busy.value = false
        toast.success('Profile saved')
      }
      return { profile, busy, save }
    },
    template: `
      <AuthLayout variant="centered">
        <AuthCard wide style="width: min(56rem, 100%)">
          <AuthHeading title="Tell the clinic about you" lead="Patients see the name, the title and the photo when they book." />
          <Split side="end" aside-width="16rem" gap="xl">
            <form class="sb-stack" novalidate @submit.prevent="save">
              <Grid :columns="2" gap="md" min="12rem">
                <Field label="Name"><Input v-model="profile.name" autocomplete="name" /></Field>
                <Field label="Title"><Input v-model="profile.title" autocomplete="organization-title" /></Field>
              </Grid>
              <Field label="Specialties"><Select v-model="profile.specialties" multiple searchable :options="[{ value: 'implants', label: 'Implants' }, { value: 'ortho', label: 'Orthodontics' }, { value: 'kids', label: 'Children' }, { value: 'surgery', label: 'Surgery' }, { value: 'hygiene', label: 'Hygiene' }]" /></Field>
              <Grid :columns="2" gap="md" min="12rem">
                <Field label="Language of the desk"><Select v-model="profile.language" :options="[{ value: 'en', label: 'English' }, { value: 'ru', label: 'Русский' }, { value: 'hy', label: 'Հայերեն' }]" /></Field>
                <Field label="Time zone"><Select v-model="profile.zone" :options="[{ value: 'yerevan', label: 'Yerevan, GMT+4' }, { value: 'moscow', label: 'Moscow, GMT+3' }, { value: 'tbilisi', label: 'Tbilisi, GMT+4' }]" /></Field>
              </Grid>
              <Field label="Remind me about visits">
                <div class="sb-stack-sm"><Switch v-model="profile.sms" label="SMS an hour before" /><Switch v-model="profile.email" label="Email the evening before" /><Switch v-model="profile.digest" label="Plan of the day at 8:00" /></div>
              </Field>
              <div class="sb-auth-between"><Button variant="ghost" tone="neutral">Skip for now</Button><Button type="submit" :loading="busy">Save and continue</Button></div>
            </form>
            <template #aside>
              <Card variant="elevated" title="Preview" :level="2">
                <div class="sb-stack-sm" style="justify-items: center; text-align: center">
                  <Motion preset="pop" mode="out-in"><Avatar :key="profile.name" :name="profile.name || '?'" size="xl" /></Motion>
                  <strong>{{ profile.name || 'Your name' }}</strong>
                  <span style="color: var(--m-text-muted)">{{ profile.title }}</span>
                  <MotionGroup tag="div" preset="pop" class="sb-row" style="justify-content: center">
                    <Badge v-for="s in profile.specialties" :key="s" tone="primary">{{ s }}</Badge>
                  </MotionGroup>
                </div>
              </Card>
            </template>
          </Split>
        </AuthCard>
      </AuthLayout>`,
  }),
}

export const RequestAccess: Story = {
  parameters: note('A closed product: the person asks for access, the team answers within a day.'),
  render: () => ({
    components,
    setup() {
      const sent = ref(false)
      const busy = ref(false)
      const size = ref('small')
      const send = async () => {
        busy.value = true
        await wait(900)
        busy.value = false
        sent.value = true
      }
      return { sent, busy, size, send, reason: ref('') }
    },
    template: `
      <AuthLayout variant="aside" hero="quote">
        <AuthCard :boxed="false" preset="slide-end">
          <Motion preset="blur-up" mode="out-in">
            <form v-if="!sent" key="form" class="sb-stack" novalidate @submit.prevent="send">
              <AuthHeading title="Request access" lead="Momo Desk opens clinic by clinic. Tell us about yours." />
              <Field label="Work email" required><Input type="email" autocomplete="email" /></Field>
              <Field label="Clinic" required><Input autocomplete="organization" /></Field>
              <Field label="Size"><SegmentedControl v-model="size" block :options="[{ value: 'small', label: '1 to 5' }, { value: 'medium', label: '6 to 30' }, { value: 'large', label: '30+' }]" /></Field>
              <Field label="What do you use now?" optional hint="Paper, Excel, another CRM"><Textarea v-model="reason" autosize :rows="3" /></Field>
              <Button type="submit" block size="lg" :loading="busy">Send the request</Button>
            </form>
            <div v-else key="sent" class="sb-stack">
              <AuthHeading icon="lucide:circle-check" tone="positive" title="Request received" lead="We answer within one working day. Look for a letter from team@momo.app." />
              <Timeline :items="[{ id: 1, title: 'Request received', time: 'Now', tone: 'positive' }, { id: 2, title: 'Call with the team', time: 'Tomorrow' }, { id: 3, title: 'Desk opened', time: 'This week' }]" />
            </div>
          </Motion>
        </AuthCard>
      </AuthLayout>`,
  }),
}
