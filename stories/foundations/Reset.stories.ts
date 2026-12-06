import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { expect } from 'storybook/test'
import { docs, kit } from '../kit.ts'

const meta: Meta = {
  title: 'Foundations/Reset',
  parameters: docs(`
The kit ships its own reset in the layer \`momo.reset\`, below tokens and components, so any style of the app wins over it without \`!important\`. What it does:

- \`box-sizing: border-box\` and no default margins everywhere;
- the page takes the font, size, line height and colours of the preset, and \`min-height: 100dvh\`;
- form controls inherit the font, media are blocks that never overflow, \`[hidden]\` always hides;
- headings get \`text-wrap: balance\`, paragraphs \`pretty\`, long words break;
- a visible focus ring from tokens on any focusable element, \`:target\` keeps a gap under a sticky header;
- height animates to \`auto\` (\`interpolate-size\`), reduced motion stops animations;
- the scroll bar of the page and of \`.m-scrollbar\` takes the colours of the preset; \`.m-scrollbar-none\` hides a bar, \`.m-scrollbar-stable\` keeps its place.

It does not remove focus outlines or block clicks on disabled controls. Turn it off with \`reset: false\` in the plugin or \`momoUI.reset: false\` in Nuxt: the root gets \`data-m-reset="off"\` and the layer matches nothing.
`),
}
export default meta

export const Elements: StoryObj = {
  render: () => ({
    components: kit,
    template: `
      <Container size="prose" padding="none">
        <Stack gap="md">
          <h2>A heading that wraps over two lines stays balanced on any width</h2>
          <p>Plain text with <a href="#reset">a link</a>, <code>code</code>, <kbd>Ctrl</kbd> and <abbr title="Value added tax">VAT</abbr>.</p>
          <hr>
          <button type="button">A native button</button>
          <div class="m-scrollbar" tabindex="0" aria-label="Scrolling list" role="region" style="max-height: 6rem; overflow: auto"><p v-for="n in 12" :key="n">Line {{ n }}</p></div>
        </Stack>
      </Container>`,
  }),
  play: async ({ canvasElement }) => {
    const heading = canvasElement.querySelector('h2') as HTMLElement
    await expect(getComputedStyle(heading).marginBlockStart).toBe('0px')
    await expect(getComputedStyle(heading).boxSizing).toBe('border-box')
    await expect(getComputedStyle(canvasElement.querySelector('button') as HTMLElement).fontFamily).toBe(getComputedStyle(document.body).fontFamily)
  },
}
