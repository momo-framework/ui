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
  const size = Math.max(Math.min(SMALLEST, track / 2), track * view / full)
  return { size, offset: Math.min(1, Math.max(0, scrolled / hidden)) * (track - size) }
}

export function scrollAt({ view, full }: ScrollSize, track: number, thumb: number, offset: number): number {
  return Math.min(1, Math.max(0, offset / (track - thumb))) * (full - view)
}

let holds: boolean | undefined

export function holdsWhenMirrored(): boolean {
  if (holds === undefined) {
    const box = document.createElement('div')
    box.style.cssText = 'position:fixed;inset:0 auto auto 0;visibility:hidden;direction:rtl;overflow:auto;width:20px;height:20px'
    box.innerHTML = '<div style="width:60px;height:1px"></div><div style="position:sticky;inset-inline:0;width:0;height:0"></div>'
    document.body.append(box)
    const stuck = box.lastElementChild as HTMLElement
    const before = stuck.getBoundingClientRect().left
    box.scrollLeft = -20
    holds = Math.abs(stuck.getBoundingClientRect().left - before) < 1
    box.remove()
  }
  return holds
}
