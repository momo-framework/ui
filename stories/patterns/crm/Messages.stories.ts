import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, nextTick, ref } from 'vue'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Messages',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const threads = [
  { id: 1, name: 'Ani Petrosyan', last: 'Can I come at three instead?', time: '10:41', unread: 2 },
  { id: 2, name: 'Narek Avetisyan', last: 'Thank you, see you tomorrow', time: '09:15', unread: 0 },
  { id: 3, name: 'Sona Mkrtchyan', last: 'Reminder: visit on 8 November at 16:00', time: 'Yesterday', unread: 0 },
  { id: 4, name: 'Gor Vardanyan', last: 'Is the X-ray ready?', time: 'Monday', unread: 1 },
]

export const Conversation: StoryObj = {
  parameters: note('SMS and messengers in one thread per patient. Templates fill the usual answers; Enter sends, Shift+Enter breaks the line.'),
  render: () => ({
    components: desk,
    setup() {
      const current = ref(1)
      const text = ref('')
      const list = ref<HTMLElement>()
      const messages = ref([
        { id: 1, own: true, text: 'Dear Ani, your visit to Dr. Hakobyan is tomorrow at 10:30.', time: 'Yesterday, 18:00' },
        { id: 2, own: false, text: 'Hello! Something came up in the morning.', time: '10:40' },
        { id: 3, own: false, text: 'Can I come at three instead?', time: '10:41' },
      ])
      const thread = computed(() => threads.find(t => t.id === current.value))
      const send = async () => {
        if (!text.value.trim()) {
          return
        }
        messages.value.push({ id: Date.now(), own: true, text: text.value.trim(), time: 'Now' })
        text.value = ''
        await nextTick()
        list.value?.scrollTo({ top: list.value.scrollHeight, behavior: 'smooth' })
      }
      const onKey = (event: KeyboardEvent) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          void send()
        }
      }
      const templates = [
        { label: 'Time moved', onSelect: () => (text.value = 'Done, your visit is moved to 15:00 today.') },
        { label: 'Address', onSelect: () => (text.value = 'We are at 12 Abovyan Street, entrance from the yard.') },
        { label: 'Payment link', onSelect: () => (text.value = 'Pay online by the link: https://smile.am/pay/2611') },
      ]
      return { threads, current, thread, messages, text, list, send, onKey, templates }
    },
    template: `
      <DeskShell active="Messages">
        <PageTitle title="Messages" />
        <div class="sb-chat">
          <nav class="sb-chat__list" aria-label="Conversations">
            <button v-for="t in threads" :key="t.id" type="button" class="sb-thread-item" :aria-current="t.id === current ? 'true' : undefined" @click="current = t.id">
              <Avatar :name="t.name" size="sm" />
              <span class="sb-lines__grow"><strong>{{ t.name }}</strong><small style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap">{{ t.last }}</small></span>
              <span class="sb-stack-sm" style="justify-items: end; gap: .25rem"><small class="sb-muted">{{ t.time }}</small><Badge v-if="t.unread" tone="primary" variant="solid">{{ t.unread }}</Badge></span>
            </button>
          </nav>
          <section class="sb-chat__thread" :aria-label="'Conversation with ' + thread?.name">
            <header class="sb-chat__head">
              <span class="sb-person" style="flex: 1"><Avatar :name="thread?.name ?? ''" size="sm" /><span><strong>{{ thread?.name }}</strong><small>SMS · +374 91 204 118</small></span></span>
              <Button square variant="ghost" tone="neutral" aria-label="Call"><Icon name="lucide:phone" /></Button>
              <Button square variant="ghost" tone="neutral" aria-label="Open the card"><Icon name="lucide:eye" /></Button>
            </header>
            <ol ref="list" class="sb-chat__messages" aria-live="polite">
              <li v-for="m in messages" :key="m.id" class="sb-bubble" :data-own="m.own || undefined">{{ m.text }}<small>{{ m.time }}</small></li>
            </ol>
            <form class="sb-chat__compose" @submit.prevent="send">
              <Menu :items="templates" label="Templates" placement="top-start">
                <template #trigger="{ props }"><Button v-bind="props" square variant="ghost" tone="neutral" aria-label="Templates"><Icon name="lucide:text-quote" /></Button></template>
              </Menu>
              <Textarea v-model="text" :rows="1" autosize :max-rows="5" placeholder="Message" aria-label="Message" style="flex: 1" @keydown="onKey" />
              <Button type="submit" square aria-label="Send" :disabled="!text.trim()"><Icon name="lucide:send-horizontal" /></Button>
            </form>
          </section>
        </div>
      </DeskShell>`,
  }),
}
