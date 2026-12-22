import { afterEach, beforeEach } from 'vitest'
import { watchStory } from './story-check.ts'
import type { StoryWatch } from './story-check.ts'
import { crookedIn } from './story-themes.ts'

let watch: StoryWatch

beforeEach(() => {
  watch = watchStory()
})

afterEach(() => watch.end(() => crookedIn(document)))
