import type { StoryContext } from '@storybook/vue3-vite'
import { page } from 'vitest/browser'
import { afterEach, beforeEach, expect } from 'vitest'
import './setup.ts'

const NOW = new Date('2026-03-12T10:30:00Z')
const SCHEMES = ['light', 'dark'] as const
const EXCLUDED = 'no-visual'
const OPEN = ':popover-open, [aria-modal="true"]'

const resting = document.createElement('style')
resting.textContent = '.m-scroll-bars:not([data-type="always"]) > [data-part="track"] { visibility: hidden; }'
document.head.append(resting)

const frame = () => new Promise(resolve => requestAnimationFrame(resolve))

const playing = () => document.getAnimations().filter(({ playState, effect }) => playState === 'running' && effect?.getComputedTiming().endTime !== Infinity)

async function settled(): Promise<void> {
  while (playing().length > 0) {
    await frame()
  }
}

function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = Math.random
const RealDate = Date
let shift = 0

class ShiftedDate extends RealDate {
  constructor(...args: unknown[]) {
    super(...((args.length > 0 ? args : [RealDate.now() + shift]) as [number]))
  }

  static override now() {
    return RealDate.now() + shift
  }
}

beforeEach(() => {
  shift = NOW.getTime() - RealDate.now()
  globalThis.Date = ShiftedDate as DateConstructor
  Math.random = seeded(42)
})

const theme = {
  read: () => document.documentElement.dataset.theme,
  write: (value: string | undefined) => (value === undefined ? void Reflect.deleteProperty(document.documentElement.dataset, 'theme') : void (document.documentElement.dataset.theme = value)),
}

async function shoot(id: string) {
  const root = document.querySelector<HTMLElement>('.sb-momo')
  if (!root) {
    throw new Error(`The story ${id} drew no .sb-momo, so there is nothing to compare. Tag it "${EXCLUDED}" if that is meant`)
  }
  await settled()
  const overlay = document.body.querySelector(OPEN) !== null
  const target = overlay ? document.body : root
  const before = { theme: theme.read(), height: root.style.minHeight, id: target.getAttribute('data-testid') }
  target.dataset.testid = 'visual-shot'
  root.style.minHeight = overlay ? before.height : '0'
  try {
    for (const scheme of SCHEMES) {
      theme.write(scheme)
      await document.fonts.ready
      await frame()
      await frame()
      await expect.element(page.getByTestId('visual-shot')).toMatchScreenshot(`${id}-${scheme}`)
    }
  }
  finally {
    theme.write(before.theme)
    root.style.minHeight = before.height
    if (before.id === null) {
      delete target.dataset.testid
    }
    else {
      target.dataset.testid = before.id
    }
  }
}

afterEach(async (context) => {
  const story = (context as unknown as { story?: StoryContext }).story
  const id = (context.task.meta as { storyId?: string }).storyId
  try {
    if (!story || context.task.result?.state === 'fail' || story.tags.includes(EXCLUDED)) {
      return
    }
    if (!id) {
      throw new Error(`The story "${context.task.name}" has no id, so its screenshots have no name`)
    }
    await shoot(id)
  }
  finally {
    globalThis.Date = RealDate
    Math.random = random
  }
})
