import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ConversationItem } from '../../src/conversation.ts'
import { docs, kit, note } from '../kit.ts'

const meta = {
  title: 'Components/Data/Conversation',
  component: ConversationItem,
  args: { title: 'Lilit Sargsyan', preview: 'Can I move my visit to Friday afternoon, after five?', author: 'You:', time: '10:42', datetime: '2026-12-02T10:42', unread: 2, unreadLabel: '2 unread', status: 'info', statusLabel: 'The assistant answers', icon: 'lucide:send', iconLabel: 'Telegram' },
  parameters: docs('A chat screen from the kit: `ConversationItem` in the list, `DateDivider`, `MessageGroup` and `Message` in the thread. Flat, without shadows, the same height for every row.'),
  render: args => ({ components: { ConversationItem }, setup: () => ({ args }), template: '<div class="sb-card" style="max-width: 22rem"><ConversationItem v-bind="args" /></div>' }),
} satisfies Meta<typeof ConversationItem>

export default meta
type Story = StoryObj<typeof meta>

export const Playground: Story = {}

export const Thread: Story = {
  parameters: note('Messages of one author within a few minutes are one group with one time; the day is a divider; new messages start under the primary line.'),
  render: () => ({
    components: kit,
    template: `
      <div class="sb-card" style="max-width: 40rem; display: flex; flex-direction: column; gap: var(--m-space-md)">
        <DateDivider label="Yesterday" datetime="2026-12-01" />
        <MessageGroup author="Lilit Sargsyan" time="18:02" datetime="2026-12-01T18:02">
          <Message>Hello!</Message>
          <Message>Can I move my visit to Friday afternoon, after five?</Message>
        </MessageGroup>
        <DateDivider label="New messages" tone="primary" />
        <MessageGroup side="end" author="Anna" time="09:15" datetime="2026-12-02T09:15">
          <Message side="end">Friday at 17:30 is free with Dr. Petrosyan.<template #footer>Delivered</template></Message>
          <Message side="end" failed>Shall I book it?<template #footer>Not sent · <Button size="sm" variant="ghost">Retry</Button></template></Message>
        </MessageGroup>
        <MessageGroup side="end" time="09:16"><template #author><Icon name="lucide:sparkles" /> Assistant</template>
          <Message side="end">Choose a time:<template #extra><Button size="sm" variant="outline" tone="neutral">17:30</Button><Button size="sm" variant="outline" tone="neutral">18:00</Button></template></Message>
        </MessageGroup>
      </div>`,
  }),
}
