const MODES = [
  { title: '320 px', width: 320, size: '', dir: 'ltr', long: false },
  { title: '320 px, Armenian, right to left', width: 320, size: '', dir: 'rtl', long: true },
  { title: '640 px, text at 200%', width: 640, size: '200%', dir: 'ltr', long: false },
] as const

const CLIPS = /auto|scroll|hidden|clip/
const ARMENIAN = 'աբգդեզէըթժիլխծկհձղճմյնշոչպ'
const LONGER = 1.3

export type Resize = (width: number) => Promise<unknown>

export function longArmenian(text: string): string {
  return text.replace(/[A-Za-z]{4,}/g, (word) => {
    const letters = Array.from({ length: Math.ceil(word.length * LONGER) }, (_, index) => word.charCodeAt(index % word.length) % ARMENIAN.length)
    return letters.map(at => ARMENIAN[at]).join('')
  })
}

function lengthen(root: Element): () => void {
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const before: [Text, string][] = []
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    if (!node.parentElement?.closest('style, script, code, pre')) {
      before.push([node, node.data])
      node.data = longArmenian(node.data)
    }
  }
  return () => before.forEach(([node, text]) => (node.data = text))
}

function clipped(element: Element): boolean {
  for (let above = element.parentElement; above && above !== document.body; above = above.parentElement) {
    if (CLIPS.test(getComputedStyle(above).overflowX)) {
      return true
    }
  }
  return false
}

const nameOf = (element: Element) => `${element.getAttribute('data-scope') ?? element.tagName.toLowerCase()} ${element.getAttribute('data-part') ?? element.className}`.trim()

export function overflowing(root: Document): string[] {
  const width = root.documentElement.clientWidth
  const drawn = [...root.body.querySelectorAll('*')].filter(element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
  const out = drawn.filter((element) => {
    const { left, right, width: own } = element.getBoundingClientRect()
    return own > 1 && (right > width + 1 || left < -1) && !clipped(element)
  })
  const cut = drawn.filter((element) => {
    const { overflowX, textOverflow } = getComputedStyle(element)
    const speaks = [...element.childNodes].some(node => node instanceof Text && node.data.trim() !== '')
    return speaks && element.clientWidth > 1 && element.scrollWidth > element.clientWidth + 1 && /hidden|clip/.test(overflowX) && textOverflow !== 'ellipsis'
  })
  return [
    ...out.filter(element => !out.some(other => other !== element && other.contains(element))).map(element => `${nameOf(element)} leaves the page`),
    ...cut.map(element => `${nameOf(element)} cuts its text`),
  ]
}

const drawnAgain = async () => {
  for (let frame = 0; frame < 3; frame++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
  }
}

export async function tightIn(root: Document, resize: Resize, width: number): Promise<string[]> {
  const page = root.documentElement
  const story = root.querySelector<HTMLElement>('.sb-momo')
  if (!story) {
    return []
  }
  const before = { size: page.style.fontSize, dir: page.dir, own: story.dir }
  const found = new Set<string>()
  try {
    for (const mode of MODES) {
      page.style.fontSize = mode.size
      page.dir = mode.dir
      story.dir = mode.dir
      const giveBack = mode.long ? lengthen(root.body) : undefined
      await resize(mode.width)
      await drawnAgain()
      overflowing(root).forEach(fault => found.add(`${mode.title}: ${fault}`))
      giveBack?.()
    }
  }
  finally {
    page.style.fontSize = before.size
    page.dir = before.dir
    story.dir = before.own
    await resize(width)
  }
  return [...found]
}
