export type InteractionKind = 'pointer' | 'keyboard'

export type InteractionDevice = 'touch' | 'mouse'

export interface InteractionReport {
  version: string
  route: string
  device: InteractionDevice
  kind: InteractionKind
  part: string | null
  inp: number
  wait: number
  work: number
  paint: number
  interactions: number
}

export interface InteractionWatch {
  version: string
  route: () => string
  send: (report: InteractionReport) => void
  share?: number
}

export interface InteractionShift {
  route: string
  device: InteractionDevice
  kind: InteractionKind
  before: number | null
  after: number | null
  visits: [before: number, after: number]
  enough: boolean
}

interface Interaction {
  id: number
  start: number
  duration: number
  workStart: number
  workEnd: number
  kind: InteractionKind
  part: string | null
}

const SAME_FRAME = 8
const KEPT = 10
const PER_OUTLIER = 50
const NOTICEABLE = 16
const LEAST_VISITS = 200

const whole = (value: number) => Math.max(0, Math.round(value))

function partOf(target: Node | null): string | null {
  const element = target instanceof Element ? target : target?.parentElement
  const owner = element?.closest('[data-scope]')
  return owner ? [owner.getAttribute('data-scope'), owner.getAttribute('data-part')].filter(Boolean).join('.') : null
}

function interactionOf(entry: PerformanceEventTiming): Interaction {
  return {
    id: entry.interactionId,
    start: entry.startTime,
    duration: entry.duration,
    workStart: entry.processingStart,
    workEnd: entry.processingEnd,
    kind: entry.name.startsWith('key') ? 'keyboard' : 'pointer',
    part: partOf(entry.target),
  }
}

const paintedAt = ({ start, duration }: Interaction) => start + duration

function joined(known: Interaction, next: Interaction): Interaction {
  const longer = next.duration > known.duration ? next : known
  return Math.abs(paintedAt(known) - paintedAt(next)) > SAME_FRAME
    ? longer
    : { ...longer, workStart: Math.min(known.workStart, next.workStart), workEnd: Math.max(known.workEnd, next.workEnd) }
}

export function watchInteractions({ version, route, send, share = 1 }: InteractionWatch): () => void {
  if (typeof PerformanceObserver === 'undefined' || !PerformanceObserver.supportedEntryTypes.includes('event') || Math.random() >= share) {
    return () => {}
  }
  const device: InteractionDevice = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse'
  let slowest: Interaction[] = []
  let seen = new Set<number>()
  let place = route()

  const flush = () => {
    const chosen = slowest[Math.min(slowest.length - 1, Math.floor(seen.size / PER_OUTLIER))]
    if (chosen) {
      const { start, duration, workStart, workEnd, kind, part } = chosen
      const wait = Math.max(0, workStart - start)
      const work = Math.min(workEnd - workStart, duration - wait)
      send({ version, route: place, device, kind, part, inp: whole(duration), wait: whole(wait), work: whole(work), paint: whole(duration - wait - work), interactions: seen.size })
    }
    slowest = []
    seen = new Set()
    place = route()
  }

  const read = (entries: PerformanceEntryList) => {
    for (const entry of entries as PerformanceEventTiming[]) {
      const id = entry.interactionId
      if (!id) {
        continue
      }
      if (route() !== place) {
        flush()
      }
      seen.add(id)
      const known = slowest.find(item => item.id === id)
      const next = interactionOf(entry)
      slowest = [...slowest.filter(item => item !== known), known ? joined(known, next) : next].sort((a, b) => b.duration - a.duration).slice(0, KEPT)
    }
  }

  const observer = new PerformanceObserver(list => read(list.getEntries()))
  observer.observe({ type: 'event', buffered: true, durationThreshold: NOTICEABLE } as PerformanceObserverInit)

  const onHide = () => {
    if (document.visibilityState === 'hidden') {
      read(observer.takeRecords())
      flush()
    }
  }
  document.addEventListener('visibilitychange', onHide)

  return () => {
    observer.disconnect()
    document.removeEventListener('visibilitychange', onHide)
  }
}

const groupOf = ({ route, device, kind }: InteractionReport) => JSON.stringify([route, device, kind])

function worstQuarter(values: number[]): number | null {
  return values.sort((a, b) => a - b)[Math.ceil(values.length * 0.75) - 1] ?? null
}

export function compareInteractions(before: readonly InteractionReport[], after: readonly InteractionReport[], { least = LEAST_VISITS }: { least?: number } = {}): InteractionShift[] {
  return [...new Set([...before, ...after].map(groupOf))].sort().map((group) => {
    const [route, device, kind] = JSON.parse(group) as [string, InteractionDevice, InteractionKind]
    const [old, now] = [before, after].map(reports => reports.filter(report => groupOf(report) === group).map(({ inp }) => inp)) as [number[], number[]]
    return { route, device, kind, before: worstQuarter(old), after: worstQuarter(now), visits: [old.length, now.length], enough: Math.min(old.length, now.length) >= least }
  })
}
