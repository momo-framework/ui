export type ScrollAxis = 'block' | 'inline'

export interface ScrollSize {
  view: number
  full: number
}

export interface Thumb {
  size: number
  offset: number
}

const SMALLEST = 24

export function thumbOf({ view, full }: ScrollSize, track: number, scrolled: number): Thumb | null {
  const hidden = full - view
  if (hidden <= 1 || track <= 0) {
    return null
  }
  const size = Math.min(track, Math.max(SMALLEST, track * view / full))
  return { size, offset: Math.min(1, Math.max(0, scrolled / hidden)) * (track - size) }
}

export function scrollAt({ view, full }: ScrollSize, track: number, thumb: number, offset: number): number {
  const way = track - thumb
  return way <= 0 ? 0 : Math.min(1, Math.max(0, offset / way)) * (full - view)
}
