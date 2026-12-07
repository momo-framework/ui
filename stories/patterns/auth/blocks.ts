import type { Component, PropType, Ref } from 'vue'
import { computed, defineComponent, onBeforeUnmount, ref, watch } from 'vue'
import { useMotion, useToast } from '../../../src/index.ts'
import { QrCode } from '@momo-framework/qrcode'
import { kit } from '../../kit.ts'

export const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export function useShake(target: Ref<HTMLElement | { $el: HTMLElement } | null | undefined>) {
  const { gsap, reduced } = useMotion()
  return () => {
    const node = target.value
    const element = node instanceof HTMLElement ? node : node?.$el
    if (!element || reduced()) {
      return
    }
    void gsap().then(engine => engine.fromTo(element, { x: 0 }, { keyframes: { x: [-10, 9, -7, 5, -2, 0] }, duration: 0.45, ease: 'power2.out', clearProps: 'transform' }))
  }
}

export function useCountdown(seconds: number) {
  const left = ref(seconds)
  let timer: ReturnType<typeof setInterval> | undefined
  const start = () => {
    clearInterval(timer)
    left.value = seconds
    timer = setInterval(() => {
      left.value -= 1
      if (left.value <= 0) {
        clearInterval(timer)
      }
    }, 1000)
  }
  onBeforeUnmount(() => clearInterval(timer))
  start()
  return { left, start }
}

const RULES = [
  (value: string) => value.length >= 12,
  (value: string) => /\p{Ll}/u.test(value) && /\p{Lu}/u.test(value),
  (value: string) => /\p{Nd}/u.test(value),
  (value: string) => /[^\p{L}\p{Nd}\s]/u.test(value),
]

export const passwordIsStrong = (value: string) => RULES.every(rule => rule(value))

export const AuthBrand = defineComponent({
  name: 'AuthBrand',
  props: { name: { type: String, default: 'Momo Desk' }, mark: { type: String, default: 'M' } },
  template: `<span class="sb-brand"><span class="sb-brand__mark" aria-hidden="true">{{ mark }}</span>{{ name }}</span>`,
})

export const AuthHeading = defineComponent({
  name: 'AuthHeading',
  components: kit,
  props: {
    title: { type: String, required: true },
    lead: { type: String, default: undefined },
    icon: { type: String, default: undefined },
    tone: { type: String, default: 'primary' },
    center: { type: Boolean, default: false },
    pulse: { type: Boolean, default: false },
  },
  template: `
    <div class="sb-auth-head" :class="{ 'sb-auth-head--center': center }">
      <Motion v-if="icon" preset="pop" appear><span class="sb-auth-badge" :class="{ 'sb-auth-badge--pulse': pulse }" :data-tone="tone" aria-hidden="true"><Icon :name="icon" /></span></Motion>
      <h1 class="sb-auth-title">{{ title }}</h1>
      <p v-if="lead || $slots.default" class="sb-auth-lead"><slot>{{ lead }}</slot></p>
    </div>`,
})

export const AuthCard = defineComponent({
  name: 'AuthCard',
  components: kit,
  props: {
    boxed: { type: Boolean, default: true },
    wide: { type: Boolean, default: false },
    preset: { type: String, default: 'blur-up' },
    as: { type: String, default: 'div' },
  },
  template: `
    <Motion :preset="preset" appear>
      <component :is="as" class="sb-auth-card" :class="{ 'sb-auth-card--boxed': boxed, 'sb-auth-card--wide': wide }"><slot /></component>
    </Motion>`,
})

export const AuthHero = defineComponent({
  name: 'AuthHero',
  components: { ...kit, AuthBrand },
  props: {
    title: { type: String, default: 'Every visit, call and payment of the clinic on one desk' },
    text: { type: String, default: 'Operators book in seconds, doctors see the day ahead, the owner sees the money.' },
    variant: { type: String as PropType<'quote' | 'facts' | 'plain'>, default: 'quote' },
  },
  template: `
    <aside class="sb-auth__hero" aria-label="About Momo Desk">
      <span class="sb-auth__blob" v-parallax="0.2" style="width: 26rem; height: 26rem; inset-inline-end: -8rem; inset-block-start: -8rem" />
      <span class="sb-auth__blob" v-parallax="-0.15" style="width: 18rem; height: 18rem; inset-inline-start: -6rem; inset-block-end: 6rem" />
      <AuthBrand />
      <div class="sb-stack">
        <h2 v-reveal="{ split: 'words', stagger: 0.04 }">{{ title }}</h2>
        <p v-reveal="{ preset: 'fade-up', delay: 0.3 }">{{ text }}</p>
      </div>
      <figure v-if="variant === 'quote'" v-reveal="{ preset: 'blur-up', delay: 0.5 }" class="sb-auth__quote" style="margin: 0">
        <blockquote style="margin: 0; font-size: var(--m-font-size-lg)">We stopped losing patients between a call and a visit. The desk remembers everything.</blockquote>
        <figcaption class="sb-row"><Avatar name="Anna Hovhannisyan" size="sm" /><span>Anna Hovhannisyan, head of reception</span></figcaption>
      </figure>
      <dl v-else-if="variant === 'facts'" v-reveal="{ children: true, preset: 'fade-up', delay: 0.4 }" class="sb-auth__facts" style="margin: 0">
        <div><dt>Visits a day</dt><dd style="margin: 0"><strong>1,240</strong></dd></div>
        <div><dt>Clinics</dt><dd style="margin: 0"><strong>86</strong></dd></div>
        <div><dt>Uptime</dt><dd style="margin: 0"><strong>99.98%</strong></dd></div>
      </dl>
      <span v-else />
    </aside>`,
})

export const AuthLayout = defineComponent({
  name: 'AuthLayout',
  components: { ...kit, AuthBrand, AuthHero },
  props: {
    variant: { type: String as PropType<'centered' | 'cover' | 'split' | 'aside'>, default: 'centered' },
    reverse: { type: Boolean, default: false },
    hero: { type: String as PropType<'quote' | 'facts' | 'plain'>, default: 'quote' },
    top: { type: Boolean, default: true },
    landmark: { type: Boolean, default: true },
  },
  template: `
    <div class="sb-auth" :class="['sb-auth--' + variant, { 'sb-auth--reverse': reverse }]">
      <slot v-if="variant === 'split' || variant === 'aside'" name="hero"><AuthHero :variant="hero" /></slot>
      <component :is="landmark ? 'main' : 'div'" class="sb-auth__main sb-auth__frame">
        <div v-if="top" class="sb-auth__top">
          <AuthBrand v-if="variant === 'centered' || variant === 'cover'" />
          <span v-else />
          <div class="sb-row"><slot name="top"><LocaleSwitcher size="sm" /><ThemeSwitcher size="sm" /></slot></div>
        </div>
        <slot />
      </component>
    </div>`,
})

export const PasswordField = defineComponent({
  name: 'PasswordField',
  components: kit,
  props: {
    modelValue: { type: String, default: '' },
    label: { type: String, default: 'Password' },
    hint: { type: String, default: undefined },
    error: { type: String as PropType<string | null>, default: null },
    autocomplete: { type: String, default: 'current-password' },
    meter: { type: Boolean, default: false },
    rules: { type: Boolean, default: false },
    required: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  emits: ['update:modelValue'],
  setup(props, { emit }) {
    const value = computed({ get: () => props.modelValue, set: next => emit('update:modelValue', next) })
    return { value }
  },
  template: `
    <Field :label="label" :hint="hint" :error="error" :required="required" :disabled="disabled">
      <PasswordInput v-model="value" :autocomplete="autocomplete" :meter="meter" :rules="rules">
        <template #leading><Icon name="lucide:lock" /></template>
      </PasswordInput>
    </Field>`,
})

export interface Provider {
  id: string
  label: string
  mark: string
  hue: number
}

export const providers: Provider[] = [
  { id: 'google', label: 'Google', mark: 'G', hue: 25 },
  { id: 'microsoft', label: 'Microsoft', mark: 'M', hue: 250 },
  { id: 'apple', label: 'Apple', mark: 'A', hue: 270 },
  { id: 'gitlab', label: 'GitLab', mark: 'GL', hue: 45 },
  { id: 'sso', label: 'SAML SSO', mark: 'S', hue: 160 },
  { id: 'yandex', label: 'Yandex ID', mark: 'Y', hue: 15 },
]

export const ProviderButtons = defineComponent({
  name: 'ProviderButtons',
  components: kit,
  props: {
    layout: { type: String as PropType<'stack' | 'grid' | 'icons'>, default: 'stack' },
    only: { type: Array as PropType<string[]>, default: () => ['google', 'microsoft', 'apple'] },
    verb: { type: String, default: 'Continue with' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'md' },
  },
  emits: ['pick'],
  setup(props, { emit }) {
    const busy = ref<string | null>(null)
    const toast = useToast()
    const list = computed(() => providers.filter(provider => props.only.includes(provider.id)))
    const pick = async (provider: Provider) => {
      busy.value = provider.id
      await wait(1100)
      busy.value = null
      emit('pick', provider)
      toast.info(`Redirecting to ${provider.label}`, { description: 'The window of the provider opens in a moment.' })
    }
    return { busy, list, pick }
  },
  template: `
    <MotionGroup tag="div" preset="fade-up" :stagger="0.05" appear class="sb-auth-providers" :class="'sb-auth-providers--' + layout">
      <div v-for="provider in list" :key="provider.id" style="display: grid">
        <Tooltip :text="verb + ' ' + provider.label" :disabled="layout !== 'icons'">
          <Button block variant="outline" tone="neutral" :size="size" :loading="busy === provider.id" :disabled="busy !== null && busy !== provider.id" @click="pick(provider)">
            <span class="sb-auth-mark" :style="{ '--mark': 'oklch(48% 0.16 ' + provider.hue + ')' }" aria-hidden="true">{{ provider.mark }}</span>
            <VisuallyHidden v-if="layout === 'icons'">{{ verb }} {{ provider.label }}</VisuallyHidden>
            <span v-else>{{ layout === 'grid' ? provider.label : verb + ' ' + provider.label }}</span>
          </Button>
        </Tooltip>
      </div>
    </MotionGroup>`,
})

export const ResendTimer = defineComponent({
  name: 'ResendTimer',
  components: kit,
  props: { seconds: { type: Number, default: 30 }, label: { type: String, default: 'Send the code again' } },
  emits: ['resend'],
  setup(props, { emit }) {
    const { left, start } = useCountdown(props.seconds)
    const sending = ref(false)
    const toast = useToast()
    const resend = async () => {
      sending.value = true
      await wait(700)
      sending.value = false
      start()
      emit('resend')
      toast.success('A new code is on the way')
    }
    const clock = computed(() => `0:${String(Math.max(left.value, 0)).padStart(2, '0')}`)
    return { left, sending, resend, clock }
  },
  template: `
    <p class="sb-auth-foot" aria-live="polite">
      <Motion preset="fade" mode="out-in">
        <span v-if="left > 0" key="wait">You can ask for a new code in <strong dir="ltr">{{ clock }}</strong></span>
        <span v-else key="ready">Nothing came? <Button variant="link" size="sm" :loading="sending" @click="resend">{{ label }}</Button></span>
      </Motion>
    </p>`,
})

export const recoveryCodes = ['4F7K-92QD', 'M8XN-3T6R', 'Q2LB-7W4H', 'Z9CV-5P1J', 'H6YE-8K3S', 'R3TU-1N7A', 'W5GM-6D2F', 'B1PX-4V9L']

export const RecoveryCodes = defineComponent({
  name: 'RecoveryCodes',
  components: kit,
  props: { codes: { type: Array as PropType<string[]>, default: () => recoveryCodes }, used: { type: Array as PropType<string[]>, default: () => [] } },
  emits: ['saved'],
  setup(props, { emit }) {
    const toast = useToast()
    const copied = ref(false)
    const copy = async () => {
      await navigator.clipboard?.writeText(props.codes.join('\n'))?.catch(() => undefined)
      copied.value = true
      emit('saved')
      toast.success('Codes copied', { description: 'Paste them into a password manager.' })
      setTimeout(() => (copied.value = false), 1800)
    }
    const download = () => {
      emit('saved')
      toast.success('momo-desk-recovery-codes.txt saved')
    }
    return { copied, copy, download }
  },
  template: `
    <div class="sb-stack-sm">
      <MotionGroup tag="ul" preset="fade-up" :stagger="0.04" appear class="sb-auth-codes" aria-label="Recovery codes">
        <li v-for="code in codes" :key="code" dir="ltr" :data-used="used.includes(code) || undefined">{{ code }}<VisuallyHidden v-if="used.includes(code)">, used</VisuallyHidden></li>
      </MotionGroup>
      <div class="sb-row">
        <Button size="sm" variant="outline" tone="neutral" @click="copy">
          <template #leading><Motion preset="pop" mode="out-in"><Icon :key="String(copied)" :name="copied ? 'lucide:check' : 'lucide:copy'" /></Motion></template>
          {{ copied ? 'Copied' : 'Copy' }}
        </Button>
        <Button size="sm" variant="outline" tone="neutral" @click="download"><template #leading><Icon name="lucide:download" /></template>Download</Button>
        <Button size="sm" variant="ghost" tone="neutral" @click="download">Print</Button>
      </div>
    </div>`,
})

export const CodeForm = defineComponent({
  name: 'CodeForm',
  components: { ...kit, ResendTimer },
  props: {
    length: { type: Number, default: 6 },
    label: { type: String, default: 'Code from the app' },
    type: { type: String as PropType<'numeric' | 'alphanumeric'>, default: 'numeric' },
    resend: { type: Boolean, default: false },
    mask: { type: Boolean, default: false },
    submit: { type: String, default: 'Verify' },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'lg' },
  },
  emits: ['verified'],
  setup(props, { emit }) {
    const code = ref('')
    const busy = ref(false)
    const error = ref<string | null>(null)
    const done = ref(false)
    const tries = ref(3)
    const box = ref<HTMLElement | null>(null)
    const shake = useShake(box)
    const verify = async () => {
      if (code.value.length < props.length || busy.value) {
        error.value = code.value.length < props.length ? `Enter all ${props.length} characters` : null
        if (error.value) {
          shake()
        }
        return
      }
      busy.value = true
      error.value = null
      await wait(900)
      busy.value = false
      if (/^0+$/.test(code.value)) {
        tries.value -= 1
        error.value = tries.value > 0 ? `The code does not match. ${tries.value} ${tries.value === 1 ? 'try' : 'tries'} left.` : 'Too many tries. Ask for a new code.'
        code.value = ''
        shake()
        return
      }
      done.value = true
      emit('verified', code.value)
    }
    watch(code, () => {
      if (error.value && code.value) {
        error.value = null
      }
    })
    return { code, busy, error, done, tries, box, verify }
  },
  template: `
    <form class="sb-stack" novalidate @submit.prevent="verify">
      <div ref="box">
        <Field :label="label" :error="error" hint="Any code works here, zeros fail">
          <PinInput v-model="code" :length="length" :type="type" :mask="mask" :size="size" :disabled="busy || done || tries === 0" @complete="verify" />
        </Field>
      </div>
      <Button type="submit" block :size="size === 'lg' ? 'lg' : 'md'" :loading="busy" :disabled="done || tries === 0" :tone="done ? 'positive' : 'primary'">
        <template v-if="done" #leading><Motion preset="pop" appear><Icon name="lucide:check" /></Motion></template>
        {{ done ? 'Verified' : submit }}
      </Button>
      <ResendTimer v-if="resend" :seconds="30" @resend="tries = 3" />
    </form>`,
})

export const auth: Record<string, Component> = { AuthBrand, AuthHeading, AuthCard, AuthHero, AuthLayout, PasswordField, ProviderButtons, ResendTimer, RecoveryCodes, CodeForm }

export const parts = { ...kit, ...auth, QrCode }
