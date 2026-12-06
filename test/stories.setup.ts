import { afterEach, beforeEach } from 'vitest'

const heard: string[] = []
const original = console.warn

beforeEach(() => {
  heard.length = 0
  console.warn = (...args: unknown[]) => {
    const text = args.map(String).join(' ')
    if (text.includes('[Vue warn]')) {
      heard.push(text.split('\n')[0] as string)
    }
    original(...args)
  }
})

afterEach(() => {
  console.warn = original
  if (heard.length > 0) {
    throw new Error(`The story made Vue warn: ${heard.join('; ')}`)
  }
})
