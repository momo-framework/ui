import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import type { Ref } from 'vue'
import { useDismiss, useFocusTrap } from '../src/index.ts'

const tick = async () => {
  await flushPromises()
  await new Promise(resolve => setTimeout(resolve, 0))
}

afterEach(() => {
  document.body.innerHTML = ''
})

const trapIn = (root: HTMLElement, active: Ref<boolean>, restore?: () => HTMLElement | null) => mount(defineComponent({
  setup: () => useFocusTrap(ref(root), active, undefined, { restore }),
  render: () => h('div'),
}), { attachTo: document.body })

const box = (label: string) => {
  const root = document.createElement('div')
  root.innerHTML = `<button>${label}</button>`
  document.body.append(root)
  return root
}

describe('useFocusTrap order', () => {
  it('gives the focus only to the top trap when two open in one tick', async () => {
    const first = box('first')
    const second = box('second')
    const a = ref(false)
    const b = ref(false)
    const one = trapIn(first, a)
    const two = trapIn(second, b)
    a.value = true
    b.value = true
    await tick()
    expect(document.activeElement?.textContent).toBe('second')
    one.unmount()
    two.unmount()
  })

  it('does not take the focus when it closes before the tick', async () => {
    const root = box('inside')
    const outside = box('outside')
    ;(outside.firstElementChild as HTMLElement).focus()
    const active = ref(false)
    const trap = trapIn(root, active)
    active.value = true
    await nextTick()
    active.value = false
    await tick()
    expect(document.activeElement?.textContent).toBe('outside')
    trap.unmount()
  })
})

describe('useFocusTrap return', () => {
  it('goes to the next row when the opener is removed, to the one before at the end, or to the given target', async () => {
    const list = document.createElement('ul')
    list.innerHTML = '<li><button>a</button></li><li><button>b</button></li><li><button>c</button></li>'
    document.body.append(list)
    const dialog = box('confirm')
    const buttons = () => [...list.querySelectorAll('button')]
    const active = ref(false)
    const trap = trapIn(dialog, active)

    buttons()[1]!.focus()
    active.value = true
    await tick()
    list.children[1]!.remove()
    active.value = false
    await tick()
    expect(document.activeElement?.textContent).toBe('c')

    active.value = true
    await tick()
    list.children[1]!.remove()
    active.value = false
    await tick()
    expect(document.activeElement?.textContent).toBe('a')

    active.value = true
    await tick()
    ;(list.querySelector('button') as HTMLButtonElement).disabled = true
    active.value = false
    await tick()
    expect(document.activeElement?.textContent).toBe('confirm')
    trap.unmount()

    const row = document.createElement('div')
    row.innerHTML = '<button>x</button><button>y</button>'
    document.body.append(row)
    const bare = ref(false)
    const plain = trapIn(dialog, bare)
    ;(row.firstElementChild as HTMLElement).focus()
    bare.value = true
    await tick()
    row.firstElementChild!.remove()
    bare.value = false
    await tick()
    expect(document.activeElement?.textContent).toBe('y')
    plain.unmount()

    const target = box('target')
    const other = ref(false)
    const given = trapIn(dialog, other, () => target.firstElementChild as HTMLElement)
    other.value = true
    await tick()
    other.value = false
    await tick()
    expect(document.activeElement?.textContent).toBe('target')
    given.unmount()
  })
})

describe('useDismiss in frames', () => {
  it('closes only the top layer of the document where Escape was pressed', async () => {
    const docs = [document.implementation.createHTMLDocument('one'), document.implementation.createHTMLDocument('two')]
    const closed: string[] = []
    const layers = docs.map((doc, at) => {
      const popup = doc.createElement('div')
      doc.body.append(popup)
      return mount(defineComponent({
        setup: () => useDismiss(ref(true), () => [popup], () => closed.push(`frame ${at}`)),
        render: () => h('div'),
      }))
    })
    await tick()
    docs[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    expect(closed).toEqual(['frame 0'])
    layers.forEach(layer => layer.unmount())
  })
})

describe('useScrollLock gap', () => {
  const lockWith = async (setup: () => void) => {
    const { useScrollLock } = await import('../src/index.ts')
    setup()
    Object.defineProperty(document.documentElement, 'clientWidth', { configurable: true, value: window.innerWidth - 15 })
    const first = ref(true)
    const second = ref(true)
    const wrapper = mount(defineComponent({ setup: () => {
      useScrollLock(first)
      useScrollLock(second)
    }, render: () => h('div') }))
    return { wrapper, first, second }
  }

  afterEach(() => {
    Reflect.deleteProperty(document.documentElement, 'clientWidth')
    document.documentElement.removeAttribute('dir')
    document.documentElement.style.cssText = ''
    document.body.style.cssText = ''
  })

  it('pads the left side in RTL, keeps the own styles and waits for the last of two locks', async () => {
    const { wrapper, first, second } = await lockWith(() => {
      document.documentElement.setAttribute('dir', 'rtl')
      document.documentElement.style.direction = 'rtl'
      document.body.style.paddingLeft = '3px'
    })
    expect(document.body.style.paddingLeft).toBe('18px')
    expect(document.body.style.paddingRight).toBe('')
    second.value = false
    await nextTick()
    expect(document.body.style.overflow).toBe('hidden')
    first.value = false
    await nextTick()
    expect([document.body.style.overflow, document.body.style.paddingLeft]).toEqual(['', '3px'])
    wrapper.unmount()
  })

  it('adds no padding when the page keeps a stable gutter', async () => {
    const { wrapper } = await lockWith(() => {
      document.documentElement.style.setProperty('scrollbar-gutter', 'stable')
    })
    expect(document.body.style.overflow).toBe('hidden')
    expect(document.body.style.paddingRight).toBe('')
    wrapper.unmount()
  })
})

describe('useOverflow', () => {
  it('watches only the added rows and measures once a frame for many text changes', async () => {
    const { useOverflow } = await import('../src/composables/overflow.ts')
    const observed = new Set<Element>()
    const calls: string[] = []
    let resized: () => void = () => {}
    const { vi } = await import('vitest')
    vi.stubGlobal('ResizeObserver', class {
      constructor(run: () => void) {
        resized = run
      }

      observe = (el: Element) => {
        calls.push('observe')
        observed.add(el)
      }

      unobserve = (el: Element) => observed.delete(el)
      disconnect = () => observed.clear()
    })
    const list = document.createElement('div')
    list.innerHTML = Array.from({ length: 500 }, (_, at) => `<p>${at}</p>`).join('')
    document.body.append(list)
    let measured = 0
    const wrapper = mount(defineComponent({ setup: () => useOverflow(() => list, () => measured++), render: () => h('div') }))
    expect(measured).toBe(1)
    expect(observed.size).toBe(501)
    calls.length = 0
    const row = document.createElement('p')
    list.append(row)
    list.firstElementChild!.remove()
    await nextTick()
    expect(calls).toEqual(['observe'])
    expect(observed.size).toBe(501)
    expect(observed.has(row)).toBe(true)
    ;[...list.children].slice(0, 50).forEach((p, at) => (p.textContent = `changed ${at}`))
    await nextTick()
    await new Promise(resolve => requestAnimationFrame(resolve))
    expect(measured).toBe(2)
    resized()
    expect(measured).toBe(3)
    wrapper.unmount()
    vi.unstubAllGlobals()
  })
})
