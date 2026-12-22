import { mount } from '@vue/test-utils'
import { userEvent } from 'vitest/browser'
import { expect, it, vi } from 'vitest'
import { Button } from '../../src/index.ts'
import { watchInteractions } from '../../src/vitals.ts'
import type { InteractionReport } from '../../src/vitals.ts'

const busy = (time: number) => {
  const until = performance.now() + time
  while (performance.now() < until) {
    continue
  }
}

it('measures a slow click in a real browser and names the part of the kit', async () => {
  const sent: InteractionReport[] = []
  const stop = watchInteractions({ version: '1.0.0', route: () => 'orders', send: report => sent.push(report) })
  const wrapper = mount(Button, { props: { onClick: () => busy(120) }, slots: { default: 'Save' }, attachTo: document.body })
  await userEvent.click(wrapper.element)
  await new Promise(done => setTimeout(done, 300))
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
  document.dispatchEvent(new Event('visibilitychange'))
  stop()
  wrapper.unmount()
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({ route: 'orders', device: 'mouse', kind: 'pointer', part: expect.stringContaining('button.') })
  expect(sent[0]!.inp).toBeGreaterThanOrEqual(120)
  expect(sent[0]!.work).toBeGreaterThanOrEqual(110)
})
