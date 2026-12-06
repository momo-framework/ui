import type { PropType } from 'vue'
import { defineComponent } from 'vue'
import { parts } from './blocks.ts'
import { demoHint, useSignIn } from './flows.ts'

export const SignedIn = defineComponent({
  name: 'SignedIn',
  components: parts,
  props: { email: { type: String, required: true } },
  emits: ['back'],
  template: `
    <div class="sb-stack" aria-live="polite">
      <AuthHeading icon="lucide:circle-check" tone="positive" title="You are in" center>Opening the desk of Smile Dental for {{ email }}</AuthHeading>
      <Progress label="Loading the desk" size="sm" />
      <Button block variant="ghost" tone="neutral" @click="$emit('back')"><template #leading><Icon name="lucide:arrow-left" /></template>Back to the form</Button>
    </div>`,
})

export const SignInForm = defineComponent({
  name: 'SignInForm',
  components: { ...parts, SignedIn },
  props: {
    title: { type: String, default: 'Sign in' },
    lead: { type: String, default: 'Welcome back. Sign in to the desk of your clinic.' },
    providers: { type: Boolean, default: false },
    providerLayout: { type: String as PropType<'stack' | 'grid' | 'icons'>, default: 'stack' },
    providersFirst: { type: Boolean, default: true },
    passkey: { type: Boolean, default: false },
    signUp: { type: Boolean, default: true },
    center: { type: Boolean, default: false },
    size: { type: String as PropType<'sm' | 'md' | 'lg'>, default: 'lg' },
  },
  setup: () => ({ ...useSignIn(), demoHint }),
  template: `
    <Motion preset="blur-up" mode="out-in">
      <form v-if="!done" key="form" ref="form" class="sb-stack" novalidate @submit.prevent="submit">
        <AuthHeading :title="title" :lead="lead" :center="center" />
        <template v-if="providers && providersFirst">
          <ProviderButtons :layout="providerLayout" :size="size === 'lg' ? 'md' : size" />
          <Divider align="center">or with email</Divider>
        </template>
        <Field label="Email" :error="emailProblem" required>
          <Input v-model="email" type="email" autocomplete="username" :size="size"><template #leading><Icon name="lucide:mail" /></template></Input>
        </Field>
        <PasswordField v-model="password" :error="passwordProblem" :hint="demoHint" required />
        <div class="sb-auth-between">
          <Checkbox v-model="remember" label="Keep me signed in" />
          <Button variant="link" size="sm">Forgot password?</Button>
        </div>
        <Button type="submit" block :size="size" :loading="busy">Sign in</Button>
        <Button v-if="passkey" block :size="size" variant="soft" tone="neutral"><template #leading><Icon name="lucide:fingerprint" /></template>Sign in with a passkey</Button>
        <template v-if="providers && !providersFirst">
          <Divider align="center">or</Divider>
          <ProviderButtons :layout="providerLayout" :size="size === 'lg' ? 'md' : size" />
        </template>
        <p v-if="signUp" class="sb-auth-foot">New to Momo Desk? <Button variant="link" size="sm">Create a clinic</Button></p>
      </form>
      <SignedIn v-else key="done" :email="email" @back="reset" />
    </Motion>`,
})
