import { PATTERNS, WORDS } from './words.ts'

export type Language = 'en' | 'ru' | 'hy'

const KEY = 'momo-storybook-language'
const ATTRIBUTES = ['title', 'aria-label', 'placeholder'] as const

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ru' || value === 'hy'
}

export function storedLanguage(): Language {
  try {
    const saved = localStorage.getItem(KEY)
    if (isLanguage(saved)) {
      return saved
    }
  }
  catch {
  }
  return 'en'
}

export function storeLanguage(language: Language): void {
  try {
    localStorage.setItem(KEY, language)
  }
  catch {
  }
}

export function translate(text: string, language: Language): string {
  const words = language === 'en' ? undefined : WORDS[language]
  if (!words) {
    return text
  }
  const trimmed = text.trim()
  const exact = words[trimmed]
  if (exact !== undefined) {
    return text.replace(trimmed, exact)
  }
  for (const [pattern, replace] of PATTERNS[language] ?? []) {
    const match = trimmed.match(pattern)
    if (match) {
      return text.replace(trimmed, replace(match, part => translate(part, language)))
    }
  }
  return text
}

export interface Translator {
  use: (language: Language) => void
  stop: () => void
}

export function createTranslator(root: HTMLElement, skip: (node: Node) => boolean = () => false): Translator {
  const texts = new Map<Text, string>()
  const attributes = new Map<Element, Map<string, string>>()
  let language: Language = 'en'

  function textOf(node: Text): void {
    if (skip(node)) {
      return
    }
    const original = texts.get(node) ?? node.nodeValue ?? ''
    const shown = translate(original, language)
    if (shown !== original || texts.has(node)) {
      texts.set(node, original)
      if (node.nodeValue !== shown) {
        node.nodeValue = shown
      }
    }
  }

  function attributesOf(element: Element): void {
    if (skip(element)) {
      return
    }
    for (const name of ATTRIBUTES) {
      const value = element.getAttribute(name)
      if (value === null) {
        continue
      }
      const saved = attributes.get(element)
      const original = saved?.get(name) ?? value
      const shown = translate(original, language)
      if (shown !== original || saved?.has(name)) {
        attributes.set(element, (saved ?? new Map()).set(name, original))
        if (value !== shown) {
          element.setAttribute(name, shown)
        }
      }
    }
  }

  function visit(node: Node): void {
    if (node instanceof Text) {
      textOf(node)
      return
    }
    if (!(node instanceof Element) || skip(node)) {
      return
    }
    attributesOf(node)
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: current => (current instanceof Element && skip(current) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    })
    while (walker.nextNode()) {
      const current = walker.currentNode
      if (current instanceof Text) {
        textOf(current)
      }
      else {
        attributesOf(current as Element)
      }
    }
  }

  const idle = () => language === 'en' && texts.size === 0 && attributes.size === 0

  const observer = new MutationObserver((records) => {
    if (idle()) {
      return
    }
    write(() => {
      for (const record of records) {
        if (record.type === 'characterData' && record.target instanceof Text) {
          texts.delete(record.target)
          textOf(record.target)
        }
        else if (record.type === 'attributes' && record.target instanceof Element && record.attributeName) {
          attributes.get(record.target)?.delete(record.attributeName)
          attributesOf(record.target)
        }
        else {
          record.addedNodes.forEach(visit)
        }
      }
    })
  })

  function write(job: () => void): void {
    job()
    observer.takeRecords()
  }

  observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: [...ATTRIBUTES] })

  return {
    use(next) {
      language = next
      write(() => {
        for (const node of [...texts.keys()]) {
          if (!node.isConnected) {
            texts.delete(node)
          }
        }
        for (const element of [...attributes.keys()]) {
          if (!element.isConnected) {
            attributes.delete(element)
          }
        }
        visit(root)
      })
    },
    stop() {
      observer.disconnect()
    },
  }
}
