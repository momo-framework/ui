import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { note } from '../../kit.ts'
import { desk } from '../crm/desk.ts'

const meta: Meta = {
  title: 'Patterns/App/Error pages',
  tags: ['!autodocs'],
  parameters: { bleed: true },
}
export default meta

const page = (code: string, icon: string, title: string, text: string, actions: string) => ({
  components: desk,
  template: `
    <div class="sb-center">
      <div class="sb-error">
        <span class="sb-error__code" aria-hidden="true">${code}</span>
        <span class="sb-check__mark" style="width: 3rem; height: 3rem"><Icon name="${icon}" /></span>
        <h1>${title}</h1>
        <p>${text}</p>
        <div class="sb-row" style="justify-content: center">${actions}</div>
      </div>
    </div>`,
})

export const NotFound: StoryObj = {
  parameters: note('The address is wrong or the record is gone. Say which, offer the way back and a search.'),
  render: () => page('404', 'lucide:map-pin-off', 'No such page', 'The link is old or has a typo. The patient you were looking for may have been merged with another card.', '<Button><template #leading><Icon name="lucide:arrow-left" /></template>Back</Button><Button variant="outline" tone="neutral"><template #leading><Icon name="lucide:search" /></template>Search patients</Button>'),
}

export const Forbidden: StoryObj = {
  parameters: note('Signed in, but the role does not allow it. Name who can give access.'),
  render: () => page('403', 'lucide:lock', 'Only for managers', 'Reports on money are open to the owner and managers. Ask Vahe Sargsyan to give you the role.', '<Button>To the overview</Button><Button variant="outline" tone="neutral">Ask for access</Button>'),
}

export const ServerError: StoryObj = {
  parameters: note('Our fault: apologise once, say what is safe, give a code for the support.'),
  render: () => page('500', 'lucide:server-crash', 'Something broke on our side', 'Your input is saved. Try again in a minute; if it repeats, send the code 7F3A-21 to the support.', '<Button><template #leading><Icon name="lucide:refresh-cw" /></template>Try again</Button><Button variant="outline" tone="neutral">Write to the support</Button>'),
}

export const Offline: StoryObj = {
  parameters: note('No network: the desk keeps what it has and says what will sync later.'),
  render: () => page('', 'lucide:wifi-off', 'No connection', 'The schedule and the cards you opened stay readable. New visits are saved on this computer and sent when the network is back.', '<Button><template #leading><Icon name="lucide:refresh-cw" /></template>Check again</Button>'),
}

export const Maintenance: StoryObj = {
  parameters: note('Planned work with a time to come back.'),
  render: () => page('', 'lucide:wrench', 'Back at 07:30', 'We are moving the clinic to a faster server. Calls still reach the phones of the reception.', '<Button variant="outline" tone="neutral">Status of the service</Button>'),
}

export const Inline: StoryObj = {
  parameters: { ...note('Errors inside the desk: a block that failed loads again in place, the rest of the page keeps working.'), bleed: false },
  render: () => ({
    components: desk,
    template: `
      <div class="sb-errors">
        <div class="sb-card"><EmptyState title="The schedule did not load" description="The server answered too slowly."><template #icon><Icon name="lucide:cloud-off" /></template><template #actions><Button size="sm" variant="outline" tone="neutral"><template #leading><Icon name="lucide:refresh-cw" /></template>Load again</Button></template></EmptyState></div>
        <div class="sb-card"><EmptyState title="No access to calls" description="Telephony is on for the reception only."><template #icon><Icon name="lucide:phone-off" /></template></EmptyState></div>
        <div class="sb-card sb-stack"><Alert tone="negative" title="The invoice was not saved">The card of the patient is locked by Dr. Hakobyan. Wait a minute or ask to close it. <template #actions><Button size="sm" variant="outline" tone="neutral">Try again</Button></template></Alert></div>
      </div>`,
  }),
}
