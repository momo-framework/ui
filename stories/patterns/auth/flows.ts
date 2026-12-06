import { computed, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { useShake, wait } from './blocks.ts'

export const demoHint = 'Any password works, "wrong" fails'

export const emailError = (email: string) => {
  if (email.trim() === '') {
    return 'Enter the email you were invited with'
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : 'The email needs an @ and a domain, like name@clinic.am'
}

export function useSignIn(options: { email?: string, onSuccess?: () => void } = {}) {
  const toast = useToast()
  const email = ref(options.email ?? 'owner@acme.test')
  const password = ref('')
  const remember = ref(true)
  const busy = ref(false)
  const touched = ref(false)
  const failure = ref<string | null>(null)
  const done = ref(false)
  const form = ref<HTMLElement | null>(null)
  const shake = useShake(form)
  const emailProblem = computed(() => (touched.value ? emailError(email.value) : null))
  const passwordProblem = computed(() => (touched.value && password.value === '' ? 'Enter the password' : failure.value))
  const submit = async () => {
    touched.value = true
    failure.value = null
    if (emailError(email.value) || password.value === '') {
      shake()
      return
    }
    busy.value = true
    await wait(900)
    busy.value = false
    if (password.value === 'wrong') {
      failure.value = 'The password does not match this email. Check the keyboard layout or reset the password.'
      shake()
      return
    }
    done.value = true
    toast.success('Signed in', { description: `Welcome back, ${email.value}` })
    options.onSuccess?.()
  }
  const reset = () => {
    done.value = false
    password.value = ''
    touched.value = false
  }
  return { email, password, remember, busy, done, form, emailProblem, passwordProblem, submit, reset }
}

export const accounts = [
  { id: 1, name: 'Anna Hovhannisyan', email: 'anna@smile.am', role: 'Head of reception', clinic: 'Smile Dental', last: 'Today' },
  { id: 2, name: 'Armen Sahakyan', email: 'armen@smile.am', role: 'Dentist', clinic: 'Smile Dental', last: 'Yesterday' },
  { id: 3, name: 'Lusine Grigoryan', email: 'lusine@mother.am', role: 'Owner', clinic: 'Mother and Child', last: '3 days ago' },
]

export const workspaces = [
  { value: 'smile', label: 'Smile Dental', description: 'smile.momo.app, 3 branches', group: 'Yours' },
  { value: 'mother', label: 'Mother and Child', description: 'mother.momo.app, 1 branch', group: 'Yours' },
  { value: 'vision', label: 'Vision Eye Center', description: 'vision.momo.app, invited', group: 'Invitations' },
]
