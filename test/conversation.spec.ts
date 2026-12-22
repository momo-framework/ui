import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { ConversationItem, DateDivider, Message, MessageGroup } from '../src/conversation.ts'

describe('Message and MessageGroup', () => {
  it('draw an outgoing failed message with what sits under it, and an incoming one bare', () => {
    const out = mount(Message, {
      props: { side: 'end', failed: true },
      slots: { default: () => 'Shall I book it?', extra: () => h('button', '17:30'), footer: () => 'Not sent' },
    })
    expect(out.attributes('data-side')).toBe('end')
    expect(out.attributes('data-failed')).toBe('')
    expect(out.find('[data-part="body"]').text()).toBe('Shall I book it?')
    expect(out.find('[data-part="extra"] button').text()).toBe('17:30')
    expect(out.find('[data-part="footer"]').text()).toBe('Not sent')

    const bare = mount(Message, { slots: { default: () => 'Hello' } })
    expect(bare.attributes('data-side')).toBe('start')
    expect(bare.attributes('data-failed')).toBeUndefined()
    expect(bare.find('[data-part="extra"]').exists()).toBe(false)
    expect(bare.find('[data-part="footer"]').exists()).toBe(false)
  })

  it('names a group after its author and shows the author and the time once', () => {
    const group = mount(defineComponent({
      components: { Message, MessageGroup },
      template: '<MessageGroup side="end" author="Anna" time="09:15" datetime="2026-12-02T09:15"><Message side="end">One</Message><Message side="end">Two</Message></MessageGroup>',
    }))
    const root = group.find('section')
    expect(root.attributes('aria-label')).toBe('Anna')
    expect(root.attributes('data-side')).toBe('end')
    expect(group.findAll('[data-part="author"]')).toHaveLength(1)
    expect(group.find('time').attributes('datetime')).toBe('2026-12-02T09:15')
    expect(group.findAll('[data-scope="message"][data-part="root"]')).toHaveLength(2)
    expect(group.find('[data-part="avatar"]').exists()).toBe(false)

    const bot = mount(MessageGroup, { slots: { author: () => 'Assistant', avatar: () => h('span', 'A'), default: () => 'Hi' } })
    expect(bot.find('[data-part="author"]').text()).toBe('Assistant')
    expect(bot.find('[data-part="avatar"]').text()).toBe('A')
    expect(bot.find('time').exists()).toBe(false)

    const plain = mount(MessageGroup, { slots: { default: () => 'Hi' } })
    expect(plain.find('[data-part="header"]').exists()).toBe(false)
    const timed = mount(MessageGroup, { props: { time: '10:00' }, slots: { default: () => 'Hi' } })
    expect(timed.find('[data-part="author"]').exists()).toBe(false)
  })
})

describe('DateDivider', () => {
  it('is a separator named by its label, with the machine date when it has one', () => {
    const day = mount(DateDivider, { props: { label: 'Yesterday', datetime: '2026-12-01' } })
    expect(day.attributes('role')).toBe('separator')
    expect(day.attributes('aria-label')).toBe('Yesterday')
    expect(day.attributes('data-tone')).toBe('neutral')
    expect(day.find('time').attributes('datetime')).toBe('2026-12-01')

    const fresh = mount(DateDivider, { props: { label: 'New messages', tone: 'primary' } })
    expect(fresh.attributes('data-tone')).toBe('primary')
    expect(fresh.find('time').exists()).toBe(false)
    expect(fresh.text()).toBe('New messages')
  })
})

describe('ConversationItem', () => {
  it('keeps two lines: title and time, then status, author, preview and unread', () => {
    const item = mount(ConversationItem, { props: { title: 'Lilit Sargsyan', preview: 'Can I move my visit?', author: 'You:', time: '10:42', datetime: '2026-12-02T10:42', unread: 120, unreadLabel: '120 unread', status: 'info', statusLabel: 'The assistant answers', icon: 'lucide:send', iconLabel: 'Telegram', active: true } })
    const root = item.find('button')
    expect(root.attributes('type')).toBe('button')
    expect(root.attributes('aria-current')).toBe('true')
    expect(root.attributes('data-active')).toBe('')
    expect(root.attributes('data-unread')).toBe('')
    expect(item.find('[data-part="top"]').text()).toBe('Lilit Sargsyan10:42')
    expect(item.find('time').attributes('datetime')).toBe('2026-12-02T10:42')
    expect(item.find('[data-part="status"]').attributes()).toMatchObject({ 'data-tone': 'info', 'role': 'img', 'aria-label': 'The assistant answers' })
    expect(item.find('[data-part="author"]').text()).toBe('You:')
    expect(item.find('[data-part="preview"]').text()).toBe('You:Can I move my visit?')
    expect(item.find('[data-part="unread"]').text()).toBe('99+')
    expect(item.find('[data-part="unread"]').attributes('aria-label')).toBe('120 unread')
    expect(item.find('[data-part="channel"]').attributes('title')).toBe('Telegram')
    expect(item.find('[data-scope="avatar"]').text()).toBe('LS')
  })

  it('stays quiet when read, without a status or a channel, and renders as a link', () => {
    const link = defineComponent({ props: { to: String }, setup: (props, { slots }) => () => h('a', { href: props.to }, slots.default?.()) })
    const item = mount(ConversationItem, { props: { title: '+374 91 204 118', avatar: 'Guest', unread: 3, as: link }, attrs: { to: '/chats?chat=4' } })
    const root = item.find('a')
    expect(root.attributes('href')).toBe('/chats?chat=4')
    expect(root.attributes('type')).toBeUndefined()
    expect(root.attributes('aria-current')).toBeUndefined()
    expect(item.find('[data-part="unread"]').text()).toBe('3')
    expect(item.find('[data-scope="avatar"]').text()).toBe('G')

    const read = mount(ConversationItem, { props: { title: 'Aram' } })
    expect(read.attributes('data-unread')).toBeUndefined()
    for (const part of ['status', 'author', 'unread', 'channel', 'time']) {
      expect(read.find(`[data-part="${part}"]`).exists()).toBe(false)
    }
    expect(read.find('[data-part="preview"]').text()).toBe('')
  })
})
