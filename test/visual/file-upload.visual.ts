import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, FileUpload } from '../../src/index.ts'

afterEach(() => page.viewport(800, 1200))

const parts = () => {
  const part = (name: string) => document.querySelector<HTMLElement>(`.m-file-upload [data-part="${name}"]`)!
  return { zone: part('zone'), icon: part('icon').getBoundingClientRect(), label: part('label').getBoundingClientRect() }
}

describe('the zone of an upload', () => {
  it.each(Object.entries(presets))('shows its border in %s', (_, preset) => {
    applyPreset(createTheme(preset))
    const wrapper = mount(FileUpload, { attachTo: document.body })
    const probe = document.createElement('i')
    probe.style.color = 'var(--m-border-strong)'
    document.body.append(probe)
    expect(getComputedStyle(parts().zone).borderTopColor).toBe(getComputedStyle(probe).color)
    probe.remove()
    wrapper.unmount()
  })

  it('puts the icon beside the text on a phone and above it on a wide screen', async () => {
    applyPreset(createTheme(presets.material))
    const wrapper = mount(FileUpload, { attachTo: document.body, props: { label: 'Logo', hint: 'PNG, JPEG or WebP up to 10 MB' } })
    expect(parts().icon.bottom).toBeLessThanOrEqual(parts().label.top)

    await page.viewport(390, 800)
    expect(parts().icon.right).toBeLessThanOrEqual(parts().label.left)
    expect(parts().zone.offsetHeight).toBeLessThan(100)
    wrapper.unmount()
  })
})
