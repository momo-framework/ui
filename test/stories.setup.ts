import { afterEach, beforeEach } from 'vitest'
import { page } from 'vitest/browser'
import { watchStory } from './story-check.ts'
import type { StoryWatch } from './story-check.ts'
import { tightIn } from './story-fit.ts'
import { crookedIn } from './story-themes.ts'

let watch: StoryWatch

beforeEach(() => {
  watch = watchStory()
})

afterEach(async () => {
  const [width, height] = [innerWidth, innerHeight]
  const tight = await tightIn(document, next => page.viewport(next, height), width)
  watch.end(() => [...crookedIn(document), ...tight])
})
