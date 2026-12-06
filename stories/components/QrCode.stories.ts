import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { QrCode } from '../../src/index.ts'
import { docs, kit, note } from '../kit.ts'

const meta: Meta = {
  title: 'Components/Display/QrCode',
  component: QrCode,
  args: { value: 'otpauth://totp/Momo%20Desk:anna@smile.am?secret=JBSWY3DPEHPK3PXP&issuer=Momo%20Desk', correction: 'M', margin: 4 },
  argTypes: { correction: { control: 'inline-radio', options: ['L', 'M', 'Q', 'H'] } },
  parameters: docs(`
A real QR code of any text: a key for an authenticator app, a link to a form, a code to pair a desk. Phones read it from the screen.

- Dark modules on white in both schemes: scanners do not read an inverted code.
- \`margin\` is the quiet zone in modules; 4 is what the standard asks for.
- \`correction\` from \`L\` to \`H\` trades size for tolerance to glare and scratches.
- One path per code, so a big one does not create thousands of nodes.
`),
}

export default meta
type Story = StoryObj

export const Playground: Story = {}

export const Pairing: Story = {
  parameters: note('Next to the secret for those who type it by hand.'),
  render: () => ({
    components: kit,
    template: `
      <div class="sb-row" style="align-items: center; gap: 2rem">
        <QrCode value="otpauth://totp/Momo%20Desk:anna@smile.am?secret=JBSWY3DPEHPK3PXP&issuer=Momo%20Desk" label="Code for the authenticator app" />
        <div class="sb-stack-sm" style="max-width: 18rem">
          <strong>Scan with the authenticator</strong>
          <span style="color: var(--m-text-muted)">Or type the key</span>
          <Kbd :keys="['JBSW', 'Y3DP', 'EHPK', '3PXP']" />
        </div>
      </div>`,
  }),
}

export const Levels: Story = {
  render: () => ({
    components: kit,
    template: `
      <div class="sb-row" style="align-items: end; gap: 1.5rem">
        <div v-for="level in ['L', 'M', 'Q', 'H']" :key="level" class="sb-stack-sm" style="justify-items: center">
          <QrCode value="https://smile.am/visit/2026-11-06" :correction="level" style="--m-qr-size: 8rem" />
          <span class="sb-caption">{{ level }}</span>
        </div>
      </div>`,
  }),
}
