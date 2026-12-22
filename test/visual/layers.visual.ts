import { mount } from '@vue/test-utils'
import { userEvent } from 'vitest/browser'
import { describe, expect, it } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'
import { createTheme, presets } from '@momo-framework/themes'
import { applyPreset, Dialog, Select, Tooltip } from '../../src/index.ts'

const settle = async () => {
  for (let at = 0; at < 4; at++) {
    await new Promise(resolve => requestAnimationFrame(resolve))
    await nextTick()
  }
  await new Promise(resolve => setTimeout(resolve, 250))
}

describe('layers in a dialog', () => {
  it('closes one layer per Escape, keeps Tab inside and gives the focus back at each step', async () => {
    applyPreset(createTheme(presets.material))
    const wrapper = mount(defineComponent({
      components: { MDialog: Dialog, MSelect: Select, MTooltip: Tooltip },
      setup: () => ({ open: ref(false), city: ref<string | null>(null), cities: [{ value: 'yvn', label: 'Yerevan' }, { value: 'gyu', label: 'Gyumri' }, { value: 'van', label: 'Vanadzor' }] }),
      template: `
        <button id="opener" @click="open = true">Open</button>
        <MDialog v-model:open="open" title="Visit">
          <MSelect v-model="city" :options="cities" searchable aria-label="City" />
          <MTooltip text="Saves the visit"><button id="save">Save</button></MTooltip>
        </MDialog>`,
    }), { attachTo: document.body, global: { stubs: { 'transition': false, 'transition-group': false } } })
    const opener = document.getElementById('opener') as HTMLElement
    await userEvent.click(opener)
    await settle()
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog.contains(document.activeElement)).toBe(true)

    const trigger = dialog.querySelector('[role="combobox"]') as HTMLElement
    trigger.focus()
    await userEvent.keyboard('{Enter}')
    await settle()
    await userEvent.keyboard('gyu')
    await settle()
    expect(document.querySelectorAll('[role="listbox"] [role="option"]')).toHaveLength(1)
    await userEvent.keyboard('{Escape}')
    await settle()
    expect(document.querySelector('[role="listbox"]')).toBeNull()
    expect(document.activeElement).toBe(trigger)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()

    await userEvent.keyboard('{Tab}')
    await settle()
    const save = document.getElementById('save') as HTMLElement
    expect(document.activeElement).toBe(save)
    const tip = document.querySelector('[role="tooltip"]') as HTMLElement
    expect(tip.checkVisibility()).toBe(true)
    expect(save.getAttribute('aria-describedby')).toContain(tip.id)
    await userEvent.keyboard('{Escape}')
    await settle()
    expect(tip.checkVisibility()).toBe(false)
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    expect(document.activeElement).toBe(save)

    for (let step = 0; step < 6; step++) {
      await userEvent.keyboard('{Tab}')
      expect(dialog.contains(document.activeElement)).toBe(true)
    }
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}')
    expect(dialog.contains(document.activeElement)).toBe(true)

    await userEvent.keyboard('{Escape}')
    await settle()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(opener)
    wrapper.unmount()
  })
})
