import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Avatar } from '../../src/index.ts'
import { docs } from '../kit.ts'

const meta = {
  title: 'Components/Display/Avatar',
  component: Avatar,
  args: { name: 'Ani Petrosyan', size: 'md', src: null },
  argTypes: { size: { control: 'inline-radio', options: ['sm', 'md', 'lg', 'xl'] } },
  parameters: docs('A person: a photo, or initials when there is none or it fails to load. The name is the alt text, so the avatar never needs a second label.'),
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Sizes: Story = {
  render: () => ({
    components: { Avatar },
    template: '<div class="sb-row"><Avatar name="Ani Petrosyan" size="sm" /><Avatar name="Lilit Sargsyan" /><Avatar name="Narek Avetisyan" size="lg" /><Avatar name="Մարիամ Կարապետյան" size="xl" /><Avatar name="Broken image" src="data:image/png;base64,AA==" size="lg" /></div>',
  }),
}
