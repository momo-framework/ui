const BOXES = 'button, a[href], [role="button"], [role="tab"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"], [role="option"], [role="radio"], [role="switch"]'

const px = (value: string) => Number.parseFloat(value) || 0

function inner(box: Element) {
  const rect = box.getBoundingClientRect()
  const style = getComputedStyle(box)
  return {
    top: rect.top + px(style.borderTopWidth) + px(style.paddingTop),
    bottom: rect.bottom - px(style.borderBottomWidth) - px(style.paddingBottom),
    left: rect.left + px(style.borderLeftWidth) + px(style.paddingLeft),
    right: rect.right - px(style.borderRightWidth) - px(style.paddingRight),
  }
}

export function name(element: Element) {
  const label = element.getAttribute('aria-label') ?? element.textContent?.trim().slice(0, 16) ?? ''
  return `${element.tagName.toLowerCase()}${[...element.classList].map(c => `.${c}`).join('')}${element.getAttribute('data-size') ? `[${element.getAttribute('data-size')}]` : ''}"${label}"`
}

function stacked(icon: Element, box: Element) {
  for (let node = icon.parentElement; node && node !== box.parentElement; node = node.parentElement) {
    const style = getComputedStyle(node)
    if (style.display.includes('flex') && style.flexDirection.startsWith('column') && node.children.length > 1) {
      return true
    }
  }
  return false
}

export function offCentreIcons(root: ParentNode, tolerance: number): string[] {
  const found: string[] = []
  for (const icon of root.querySelectorAll('.m-icon')) {
    const box = icon.parentElement?.closest(BOXES)
    if (!box || getComputedStyle(box).display === 'inline') {
      continue
    }
    const shape = icon.getBoundingClientRect()
    if (shape.width === 0 || shape.height === 0) {
      continue
    }
    const area = inner(box)
    const middle = (a: number, b: number) => (a + b) / 2
    const alone = (box.textContent ?? '').trim() === '' && box.querySelectorAll('.m-icon').length === 1
    const column = stacked(icon, box)
    const dx = alone || column ? middle(shape.left, shape.right) - middle(area.left, area.right) : 0
    const oneLine = area.bottom - area.top < shape.height * 2
    const dy = !column && oneLine ? middle(shape.top, shape.bottom) - middle(area.top, area.bottom) : 0
    if (Math.abs(dx) > tolerance || Math.abs(dy) > tolerance) {
      found.push(`${name(box)} icon off by ${dx.toFixed(2)},${dy.toFixed(2)}`)
    }
  }
  return found
}

const CONTROLS = [
  '.m-button[data-size]:not([data-variant="link"])',
  '.m-input[data-size]',
  '.m-segmented[data-size]',
  '.m-select[data-size] [data-part="trigger"]',
  '.m-number-input[data-size]',
  ':is(.m-date-picker, .m-date-range-picker, .m-time-picker, .m-time-range-picker, .m-duration-input)[data-size]',
].join(', ')

const CLOSE = '.m-dialog [data-scope="dialog"][data-part="close"]'

export const SUBJECTS = `.m-icon, ${CLOSE}, ${CONTROLS}`

export function sizedHeights(root: ParentNode): string[] {
  const found: string[] = []
  for (const element of root.querySelectorAll(CONTROLS)) {
    const size = element.closest('[data-size]')?.getAttribute('data-size')
    const height = element.getBoundingClientRect().height
    if (!size || height === 0) {
      continue
    }
    const probe = document.createElement('div')
    probe.style.cssText = `position:absolute;visibility:hidden;block-size:var(--m-control-height-${size})`
    element.parentElement!.append(probe)
    const token = probe.getBoundingClientRect().height
    probe.remove()
    if (Math.abs(height - token) > 0.5) {
      found.push(`SIZE ${name(element)} ${height.toFixed(2)} vs ${token.toFixed(2)}`)
    }
  }
  return found
}

export function smallCloses(root: ParentNode): string[] {
  const found: string[] = []
  for (const element of root.querySelectorAll(CLOSE)) {
    const box = element.getBoundingClientRect()
    if (box.width === 0) {
      continue
    }
    const probe = document.createElement('div')
    probe.style.cssText = 'position:absolute;visibility:hidden;block-size:var(--m-control-height-lg)'
    element.parentElement!.append(probe)
    const token = probe.getBoundingClientRect().height
    probe.remove()
    if (Math.abs(box.width - token) > 0.5 || Math.abs(box.height - token) > 0.5) {
      found.push(`CLOSE ${name(element)} ${box.width.toFixed(2)}x${box.height.toFixed(2)} vs ${token.toFixed(2)}`)
    }
  }
  return found
}
