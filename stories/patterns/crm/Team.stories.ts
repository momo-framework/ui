import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, ref } from 'vue'
import { useToast } from '../../../src/index.ts'
import { note } from '../../kit.ts'
import { desk } from './desk.ts'

const meta: Meta = {
  title: 'Patterns/CRM/Team',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const members = [
  { id: 1, name: 'Vahe Sargsyan', email: 'vahe@smile.am', roles: ['Owner'], joined: '3 March 2024', online: true },
  { id: 2, name: 'Lilit Sargsyan', email: 'lilit@smile.am', roles: ['Reception', 'Manager'], joined: '12 April 2024', online: true },
  { id: 3, name: 'Aram Hakobyan', email: 'aram@smile.am', roles: ['Doctor'], joined: '20 May 2024', online: false },
  { id: 4, name: 'Anahit Grigoryan', email: 'anahit@smile.am', roles: ['Doctor'], joined: '1 June 2025', online: false, blocked: true },
]

const invitations = [
  { id: 1, email: 'gayane@smile.am', role: 'Doctor', card: 'Dentist', expires: '15 November' },
  { id: 2, email: 'tigran@smile.am', role: 'Reception', card: null, expires: '12 November' },
]

export const Members: StoryObj = {
  parameters: note('People and their roles, invitations on their own tab. The eye opens a person; the pencil and the bin are there only for those who may use them.'),
  render: () => ({
    components: desk,
    setup() {
      const toast = useToast()
      const tab = ref('members')
      const inviting = ref(false)
      const role = ref('doctor')
      const email = ref('')
      const ready = computed(() => /.+@.+\..+/.test(email.value))
      return {
        tab,
        inviting,
        role,
        email,
        ready,
        members,
        invitations,
        memberColumns: [
          { key: 'name', label: 'Name', width: '28%' },
          { key: 'avatar', label: '', width: '3.5rem' },
          { key: 'email', label: 'Email' },
          { key: 'roles', label: 'Roles' },
          { key: 'joined', label: 'Joined', align: 'end', width: '10rem' },
          { key: 'actions', label: '', width: '8rem', align: 'end' },
        ],
        invitationColumns: [
          { key: 'email', label: 'Email', width: '32%' },
          { key: 'avatar', label: '', width: '3.5rem' },
          { key: 'role', label: 'Role' },
          { key: 'card', label: 'Card of the doctor' },
          { key: 'expires', label: 'Valid until', align: 'end', width: '9rem' },
          { key: 'actions', label: '', width: '4.5rem', align: 'end' },
        ],
        send: (close: () => void) => {
          close()
          tab.value = 'invitations'
          toast.success(`Invitation sent to ${email.value}`)
          email.value = ''
        },
      }
    },
    template: `
      <DeskShell active="Team">
        <PageTitle title="Team" lead="Who works in the clinic and what they may do">
          <Button @click="inviting = true"><template #leading><Icon name="lucide:user-plus" /></template>Invite</Button>
        </PageTitle>
        <Tabs v-model="tab" :items="[{ value: 'members', label: 'In the team', count: members.length }, { value: 'invitations', label: 'Waiting', count: invitations.length }]" label="Team" />
        <DataTable v-if="tab === 'members'" :rows="members" :columns="memberColumns" row-key="id" clickable label="Team">
          <template #cell-name="{ row }"><span class="sb-person"><span><span>{{ row.name }}</span><small>{{ row.online ? 'Online now' : 'Away' }}</small></span></span></template>
          <template #cell-avatar="{ row }"><Avatar :name="row.name" size="sm" /></template>
          <template #cell-email="{ row }"><span class="sb-muted">{{ row.email }}</span></template>
          <template #cell-roles="{ row }"><span class="sb-row" style="gap: .25rem"><Tag v-for="r in row.roles" :key="r" size="sm">{{ r }}</Tag><Badge v-if="row.blocked" tone="negative">Blocked</Badge></span></template>
          <template #cell-joined="{ row }"><span class="sb-muted sb-num">{{ row.joined }}</span></template>
          <template #cell-actions="{ row }">
            <span class="sb-row" style="gap: 0; justify-content: end; flex-wrap: nowrap">
              <Button square size="sm" variant="ghost" tone="neutral" :aria-label="'Open ' + row.name"><Icon name="lucide:eye" /></Button>
              <Button square size="sm" variant="ghost" tone="neutral" :aria-label="'Rename ' + row.name"><Icon name="lucide:pen-line" /></Button>
              <Button v-if="!row.roles.includes('Owner')" square size="sm" variant="ghost" tone="negative" :aria-label="'Remove ' + row.name"><Icon name="lucide:trash-2" /></Button>
            </span>
          </template>
        </DataTable>
        <DataTable v-else :rows="invitations" :columns="invitationColumns" row-key="id" label="Invitations">
          <template #cell-avatar="{ row }"><Avatar :name="row.email" size="sm" /></template>
          <template #cell-role="{ row }"><Tag size="sm">{{ row.role }}</Tag></template>
          <template #cell-card="{ row }"><span :class="{ 'sb-muted': !row.card }">{{ row.card ?? '—' }}</span></template>
          <template #cell-expires="{ row }"><span class="sb-muted sb-num">{{ row.expires }}</span></template>
          <template #cell-actions="{ row }"><Button square size="sm" variant="ghost" tone="negative" :aria-label="'Cancel the invitation of ' + row.email"><Icon name="lucide:x" /></Button></template>
        </DataTable>
        <Dialog v-model:open="inviting" size="sm" title="Invite to the team" description="The person gets a link that works for 7 days.">
          <form id="invite" class="sb-stack" @submit.prevent>
            <Field label="Email" required><Input v-model="email" type="email" autocomplete="off" /></Field>
            <Field label="Role"><RadioGroup v-model="role" :options="[{ value: 'doctor', label: 'Doctor', description: 'Sees the schedule and the cards of the patients' }, { value: 'reception', label: 'Reception', description: 'Books visits, answers calls' }, { value: 'manager', label: 'Manager', description: 'Everything except money and the team' }]" /></Field>
          </form>
          <template #footer="{ close }"><Button variant="outline" tone="neutral" @click="close">Cancel</Button><Button type="submit" form="invite" :disabled="!ready" @click="send(close)">Send the invitation</Button></template>
        </Dialog>
      </DeskShell>`,
  }),
}
