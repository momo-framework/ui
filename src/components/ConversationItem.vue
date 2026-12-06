<script setup lang="ts">
import { computed } from 'vue'
import type { Tone } from '../composables/toast.ts'
import type { IconProp } from '../icons/types.ts'
import { usePart } from '../pt.ts'
import type { PassThrough } from '../pt.ts'
import Avatar from './Avatar.vue'
import Icon from './Icon.vue'

const MOST_SHOWN = 99

const props = withDefaults(defineProps<{
  title: string
  preview?: string
  author?: string
  time?: string
  datetime?: string
  unread?: number
  unreadLabel?: string
  status?: Tone
  statusLabel?: string
  icon?: IconProp
  iconLabel?: string
  avatar?: string
  avatarSrc?: string | null
  active?: boolean
  as?: string | object
  pt?: PassThrough<'root' | 'avatar' | 'channel' | 'body' | 'top' | 'title' | 'time' | 'bottom' | 'status' | 'preview' | 'author' | 'unread'>
  unstyled?: boolean
}>(), { preview: '', author: undefined, time: undefined, datetime: undefined, unread: 0, unreadLabel: undefined, status: undefined, statusLabel: undefined, icon: undefined, iconLabel: undefined, avatar: undefined, avatarSrc: null, active: false, as: 'button' })

const part = usePart('conversation-item', props)

const count = computed(() => (props.unread > MOST_SHOWN ? `${MOST_SHOWN}+` : String(props.unread)))
const button = computed(() => props.as === 'button')
</script>

<template>
  <component
    :is="as"
    v-bind="part('root', { active, unread: unread > 0 })"
    :type="button ? 'button' : undefined"
    :aria-current="active ? 'true' : undefined"
  >
    <span v-bind="part('avatar')">
      <Avatar :name="avatar ?? title" :src="avatarSrc" size="md" />
      <span v-if="icon" v-bind="part('channel')" :title="iconLabel"><Icon :name="icon" :label="iconLabel" /></span>
    </span>
    <span v-bind="part('body')">
      <span v-bind="part('top')">
        <span v-bind="part('title')">{{ title }}</span>
        <time v-if="time" v-bind="part('time')" :datetime="datetime">{{ time }}</time>
      </span>
      <span v-bind="part('bottom')">
        <span v-if="status" v-bind="part('status', { tone: status })" role="img" :aria-label="statusLabel" :title="statusLabel" />
        <span v-bind="part('preview')"><span v-if="author" v-bind="part('author')">{{ author }}</span>{{ preview }}</span>
        <span v-if="unread > 0" v-bind="part('unread')" :aria-label="unreadLabel">{{ count }}</span>
      </span>
    </span>
  </component>
</template>
