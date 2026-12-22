import { describe, expect, it } from 'vitest'
import { formatBytes } from '../src/lib/bytes.ts'

describe('formatBytes', () => {
  it.each([
    [5_000_000, 'en', '5 MB'],
    [2_500_000, 'ru', '2,5 МБ'],
    [300_001, 'en', '300 kB'],
    [3_200_000_000, 'en', '3.2 GB'],
    [3_298_534_883_328, 'en', '3.3 TB'],
    [12, 'en', '12 bytes'],
    [0, 'ru', '0 байт'],
  ])('writes %d in %s as %s', (bytes, locale, text) => {
    expect(formatBytes(bytes, locale).replace(/\s/g, ' ')).toBe(text)
  })
})
