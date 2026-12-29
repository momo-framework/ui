<script setup lang="ts">
import { useEnterMotion } from '../motion/enter.ts'
import { computed, ref } from 'vue'
import { useT } from '../state/kit.ts'
import { useField } from '../state/field.ts'
import * as ICON from '../icons/glyphs.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import type { ControlSize } from '../scale.ts'
import Button from './Button.vue'
import Icon from './Icon.vue'
import Input from './Input.vue'
import Progress from './Progress.vue'
import VisuallyHidden from './VisuallyHidden.vue'

export interface PasswordRule {
  label: string
  test(value: string): boolean
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  meter?: boolean
  rules?: boolean | PasswordRule[]
  minLength?: number
  autocomplete?: string
  size?: ControlSize
  id?: string
  invalid?: boolean
  disabled?: boolean
  required?: boolean
  pt?: PassThrough<'root' | 'toggle' | 'caps' | 'details' | 'rules' | 'rule'>
  unstyled?: boolean
}>(), { minLength: 12, autocomplete: 'current-password', size: undefined, invalid: undefined, disabled: undefined, required: undefined })

const model = defineModel<string>({ default: '' })

defineSlots<{
  leading?: () => unknown
}>()

const part = usePart('password-input', props)
const vEnter = useEnterMotion(() => part.unstyled.value)
const t = useT()
const field = useField(props)
const visible = ref(false)
const capsLock = ref(false)
const input = ref<InstanceType<typeof Input>>()

const WEAKEST = { word: 'strength_too_weak', tone: 'negative' } as const

const STRONGER = [
  { word: 'strength_weak', tone: 'negative' },
  { word: 'strength_fair', tone: 'warning' },
  { word: 'strength_good', tone: 'info' },
  { word: 'strength_strong', tone: 'positive' },
] as const

const defaultRules = computed<PasswordRule[]>(() => [
  { label: t('password_length', { min: props.minLength }), test: value => [...value].length >= props.minLength },
  { label: t('password_case'), test: value => /\p{Ll}/u.test(value) && /\p{Lu}/u.test(value) },
  { label: t('password_digit'), test: value => /\p{Nd}/u.test(value) },
  { label: t('password_symbol'), test: value => /[^\p{L}\p{Nd}\s]/u.test(value) },
])

const activeRules = computed(() => (Array.isArray(props.rules) ? props.rules : defaultRules.value))
const checks = computed(() => activeRules.value.map(rule => ({ label: rule.label, met: rule.test(model.value) })))
const score = computed(() => checks.value.filter(check => check.met).length / Math.max(checks.value.length, 1))
const level = computed(() => STRONGER.filter((_, index) => score.value >= (index + 1) / STRONGER.length).at(-1) ?? WEAKEST)
const showsDetails = computed(() => (props.meter || Boolean(props.rules)) && model.value.length > 0)

function senseCapsLock(event: Event) {
  if (event instanceof KeyboardEvent) capsLock.value = event.getModifierState('CapsLock')
}

defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <div v-bind="part('root', { visible, size, disabled: field.disabled.value })" :class="$attrs.class" :style="$attrs.style as string">
    <Input
      :id="id"
      ref="input"
      v-model="model"
      v-bind="{ ...$attrs, class: undefined, style: undefined }"
      :type="visible ? 'text' : 'password'"
      :autocomplete="autocomplete"
      :size="size"
      :invalid="invalid"
      :disabled="disabled"
      :required="required"
      :unstyled="unstyled"
      spellcheck="false"
      autocapitalize="off"
      @keydown="senseCapsLock"
      @keyup="senseCapsLock"
      @blur="capsLock = false"
    >
      <template v-if="$slots.leading" #leading><slot name="leading" /></template>
      <template #trailing>
        <Button
          v-bind="part('toggle')"
          square
          size="sm"
          variant="ghost"
          tone="neutral"
          :disabled="field.disabled.value"
          :aria-label="visible ? t('hide_password') : t('show_password')"
          :title="visible ? t('hide_password') : t('show_password')"
          :aria-pressed="visible"
          :unstyled="unstyled"
          @click="visible = !visible"
        >
          <Icon :key="String(visible)" v-enter="'pop'" :name="visible ? ICON.eyeOff : ICON.eye" />
        </Button>
      </template>
    </Input>
    <p v-if="capsLock" v-bind="part('caps')" role="status">
      <Icon :name="ICON.triangleAlert" />{{ t('caps_lock') }}
    </p>
    <div v-if="showsDetails" v-enter="'fade-down'" v-bind="part('details')">
      <Progress v-if="meter" :value="score * 100" :tone="level.tone" size="sm" :label="t('password_strength', { level: t(level.word) })" :unstyled="unstyled" />
      <ul v-if="rules" v-bind="part('rules')" :aria-label="t('password_rules')">
        <li v-for="check in checks" :key="check.label" v-bind="part('rule', { met: check.met })">
          <Icon :key="String(check.met)" v-enter="check.met ? 'pop' : false" :name="check.met ? ICON.circleCheck : ICON.circle" />
          <span>{{ check.label }}<VisuallyHidden>{{ check.met ? t('rule_met') : t('rule_unmet') }}</VisuallyHidden></span>
        </li>
      </ul>
    </div>
  </div>
</template>
