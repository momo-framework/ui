import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import { note } from '../../kit.ts'
import { parts } from './blocks.ts'

const meta: Meta = {
  title: 'Patterns/Auth/Building blocks',
  tags: ['!autodocs'],
}
export default meta

type Story = StoryObj

const components = parts

export const PasswordFields: Story = {
  parameters: note('`PasswordField`: show and hide with a turning eye, a warning when Caps Lock is on, an optional strength bar and rules that tick as you type.'),
  render: () => ({
    components,
    setup: () => ({ a: ref(''), b: ref('Clinic'), c: ref('Smile-Dental-2026!'), d: ref('secret') }),
    template: `
      <Grid min="18rem" gap="xl" style="max-width: 64rem">
        <PasswordField v-model="a" label="Plain" hint="Type to see the eye work" />
        <PasswordField v-model="b" label="With strength" autocomplete="new-password" meter />
        <PasswordField v-model="c" label="With rules" autocomplete="new-password" meter rules />
        <PasswordField v-model="d" label="With an error" error="The password does not match this email" />
        <PasswordField label="Disabled" disabled model-value="hidden" />
      </Grid>`,
  }),
}

export const Providers: Story = {
  parameters: note('`ProviderButtons` in three layouts. A click shows the spinner on the chosen one and holds the others.'),
  render: () => ({
    components,
    template: `
      <div class="sb-stack" style="max-width: 26rem">
        <span class="sb-caption">Stack</span><ProviderButtons />
        <span class="sb-caption">Grid</span><ProviderButtons layout="grid" :only="['google', 'microsoft', 'apple', 'gitlab', 'sso', 'yandex']" />
        <span class="sb-caption">Icons</span><ProviderButtons layout="icons" :only="['google', 'microsoft', 'apple', 'gitlab', 'yandex']" />
      </div>`,
  }),
}

export const Codes: Story = {
  parameters: note('`CodeForm`: PinInput, a check on the last digit, a shake on a mistake and a timer before a new code. Zeros fail.'),
  render: () => ({
    components,
    template: `
      <Grid min="20rem" gap="xl" style="max-width: 56rem">
        <div class="sb-stack-sm"><span class="sb-caption">6 digits, large</span><CodeForm /></div>
        <div class="sb-stack-sm"><span class="sb-caption">4 digits with a resend</span><CodeForm :length="4" size="md" resend /></div>
        <div class="sb-stack-sm"><span class="sb-caption">8 characters, hidden</span><CodeForm :length="8" type="alphanumeric" mask size="sm" label="Code from the email" /></div>
      </Grid>`,
  }),
}

export const Resend: Story = {
  parameters: note('`ResendTimer` counts down and then gives a link that sends again.'),
  render: () => ({
    components,
    template: `<div class="sb-stack" style="max-width: 26rem"><ResendTimer :seconds="5" /><ResendTimer :seconds="15" label="Call me instead" /></div>`,
  }),
}

export const Headings: Story = {
  parameters: note('`AuthHeading` with a badge in every tone, a breathing badge for waiting, centred or at the start.'),
  render: () => ({
    components,
    template: `
      <Grid min="16rem" gap="xl">
        <AuthHeading icon="lucide:shield-check" title="Primary" lead="The default" />
        <AuthHeading icon="lucide:circle-check" tone="positive" title="Positive" lead="Done" center />
        <AuthHeading icon="lucide:triangle-alert" tone="negative" title="Negative" lead="Blocked" center />
        <AuthHeading icon="lucide:clock" tone="warning" title="Warning" lead="Expires soon" />
        <AuthHeading icon="lucide:info" tone="info" title="Info" lead="Something to know" />
        <AuthHeading icon="lucide:smartphone" pulse title="Waiting" lead="Breathes until the phone answers" center />
      </Grid>`,
  }),
}

export const QrAndCodes: Story = {
  parameters: note('`QrCode` of `@momo-framework/qrcode` draws a code from any text, `RecoveryCodes` lists codes with copy and download; used codes are struck out.'),
  render: () => ({
    components,
    template: `
      <div class="sb-row" style="align-items: start; gap: 2rem">
        <QrCode value="otpauth://totp/Momo:anna@smile.am" />
        <QrCode value="otpauth://totp/Momo:armen@smile.am" label="Another account" />
        <div style="width: 22rem"><RecoveryCodes :used="['4F7K-92QD', 'Z9CV-5P1J']" /></div>
      </div>`,
  }),
}

export const Layouts: Story = {
  parameters: { ...note('`AuthLayout` in each variant, shrunk to a thumbnail.'), bleed: true },
  render: () => ({
    components,
    setup: () => ({ variants: ['centered', 'cover', 'split', 'aside'] }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr)); gap: 1.5rem; padding: 1.5rem; background: var(--m-surface-canvas)">
        <section v-for="v in variants" :key="v" :aria-label="v" style="display: grid; gap: .5rem">
          <span class="sb-code">{{ v }}</span>
          <div style="height: 18rem; overflow: hidden; border: var(--m-border-width) solid var(--m-border-subtle); border-radius: var(--m-panel-radius)" inert>
            <div style="width: 300%; transform: scale(.3333); transform-origin: top left">
              <AuthLayout :variant="v" :top="false" :landmark="false"><AuthCard><AuthHeading title="Sign in" lead="Preview" /><Skeleton :lines="3" /><Button block>Sign in</Button></AuthCard></AuthLayout>
            </div>
          </div>
        </section>
      </div>`,
  }),
}
