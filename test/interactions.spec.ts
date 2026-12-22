import { afterEach, describe, expect, it, vi } from 'vitest'
import { compareInteractions, watchInteractions } from '../src/vitals.ts'
import type { InteractionReport } from '../src/vitals.ts'

interface Entry { interactionId?: number, name: string, startTime: number, processingStart: number, processingEnd: number, duration: number, target: Node | null }

const entry = (interactionId: number, duration: number, extra: Partial<Entry> = {}): Entry => ({ interactionId, name: 'click', startTime: 100, processingStart: 110, processingEnd: 130, duration, target: null, ...extra })

function browser(coarse = false) {
  let tell: (list: { getEntries: () => Entry[] }) => void = () => {}
  const waiting: Entry[] = []
  const disconnect = vi.fn()
  vi.stubGlobal('PerformanceObserver', class {
    static supportedEntryTypes = ['event']
    constructor(changed: typeof tell) {
      tell = changed
    }

    observe() {}
    takeRecords() {
      return waiting.splice(0)
    }

    disconnect = disconnect
  })
  vi.stubGlobal('matchMedia', () => ({ matches: coarse }))
  const hide = (state: string) => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state as DocumentVisibilityState)
    document.dispatchEvent(new Event('visibilitychange'))
  }
  return { waiting, disconnect, hide, happen: (...entries: Entry[]) => tell({ getEntries: () => entries }) }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('watchInteractions', () => {
  it('reports the slowest interaction with the part of the kit and without what was typed', () => {
    const { happen, waiting, hide } = browser(true)
    document.body.innerHTML = '<div data-scope="select" data-part="trigger"><input value="secret">text</div>'
    const input = document.querySelector('input')!
    const sent: InteractionReport[] = []
    watchInteractions({ version: '1.0.0', route: () => 'orders', send: report => sent.push(report) })
    happen(entry(0, 900), entry(1, 80), entry(2, 40, { name: 'keydown', target: input }), entry(2, 240, { name: 'keyup', target: input }), entry(2, 100))
    waiting.push(entry(3, 24, { target: input.nextSibling }))
    hide('visible')
    expect(sent).toEqual([])
    hide('hidden')
    expect(sent).toEqual([{ version: '1.0.0', route: 'orders', device: 'touch', kind: 'keyboard', part: 'select.trigger', inp: 240, wait: 10, work: 20, paint: 210, interactions: 3 }])
    expect(JSON.stringify(sent)).not.toContain('secret')
    hide('hidden')
    expect(sent).toHaveLength(1)
  })

  it('counts the handlers of all events of one frame and not the time a button was held', () => {
    const { happen, hide } = browser()
    const sent: InteractionReport[] = []
    watchInteractions({ version: '1', route: () => 'a', send: report => sent.push(report) })
    happen(
      entry(1, 24, { name: 'pointerdown', startTime: 0, processingStart: 1, processingEnd: 2 }),
      entry(1, 160, { name: 'pointerup', startTime: 500, processingStart: 504, processingEnd: 505 }),
      entry(1, 152, { name: 'click', startTime: 503, processingStart: 510, processingEnd: 630 }),
    )
    hide('hidden')
    expect(sent.map(({ inp, wait, work, paint }) => [inp, wait, work, paint])).toEqual([[160, 4, 126, 30]])
  })

  it('skips one outlier in fifty and closes the report of a route when it changes', () => {
    const { happen, hide, disconnect } = browser()
    let route = 'list'
    const sent: InteractionReport[] = []
    const stop = watchInteractions({ version: '1', route: () => route, send: report => sent.push(report) })
    happen(entry(1, 900), ...Array.from({ length: 49 }, (_, at) => entry(at + 2, 30 + at)))
    route = 'card'
    happen(entry(99, 50))
    expect(sent.map(({ route: at, inp, device, part }) => [at, inp, device, part])).toEqual([['list', 78, 'mouse', null]])
    stop()
    hide('hidden')
    expect(sent).toHaveLength(1)
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it('stays quiet outside of the share and where the browser cannot measure', () => {
    const { happen, hide } = browser()
    const send = vi.fn()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    watchInteractions({ version: '1', route: () => 'a', send, share: 0.1 })()
    happen(entry(1, 900))
    vi.stubGlobal('PerformanceObserver', undefined)
    watchInteractions({ version: '1', route: () => 'a', send })()
    hide('hidden')
    expect(send).not.toHaveBeenCalled()
  })
})

describe('compareInteractions', () => {
  const visits = (count: number, inp: (at: number) => number, extra: Partial<InteractionReport> = {}): InteractionReport[] =>
    Array.from({ length: count }, (_, at) => ({ version: '1', route: 'orders', device: 'mouse', kind: 'pointer', part: null, inp: inp(at), wait: 0, work: 0, paint: 0, interactions: 1, ...extra }))

  it('gives p75 of the same route, device and kind and says when there are too few visits', () => {
    const before = [...visits(4, at => (at + 1) * 100), ...visits(1, () => 90, { kind: 'keyboard' })]
    const after = [...visits(4, at => (at + 1) * 50), ...visits(1, () => 70, { device: 'touch' })]
    expect(compareInteractions(before, after, { least: 4 })).toEqual([
      { route: 'orders', device: 'mouse', kind: 'keyboard', before: 90, after: null, visits: [1, 0], enough: false },
      { route: 'orders', device: 'mouse', kind: 'pointer', before: 300, after: 150, visits: [4, 4], enough: true },
      { route: 'orders', device: 'touch', kind: 'pointer', before: null, after: 70, visits: [0, 1], enough: false },
    ])
    expect(compareInteractions(before, after).every(({ enough }) => !enough)).toBe(true)
  })
})
