import { motionEnter, useMotionSettings } from '@momo-framework/motion'
import type { PresetInput } from '@momo-framework/motion'
import type { Directive } from 'vue'
import { useConfig } from '../state/kit.ts'

export interface EnterMotion {
  preset?: PresetInput
  stagger?: number
  replay?: unknown
}

export type EnterValue = PresetInput | EnterMotion | false | null | undefined

function motionOf(value: EnterValue): EnterMotion {
  if (!value) {
    return {}
  }
  return typeof value === 'object' && !('from' in value) ? value : { preset: value }
}

export function useEnterMotion(unstyled: () => boolean): Directive<Element, EnterValue> {
  const config = useConfig()
  const settings = useMotionSettings()
  const play = (element: Element, value: EnterValue) => {
    if (value === false || config.motion === false || unstyled()) {
      return
    }
    const { preset = 'fade', stagger } = motionOf(value)
    void motionEnter(stagger === undefined ? element : element.children, preset, { stagger, settings })
  }
  return {
    mounted: (element, binding) => play(element, binding.value),
    updated: (element, binding) => {
      const replay = motionOf(binding.value).replay
      if (replay !== undefined && replay !== motionOf(binding.oldValue).replay) {
        play(element, binding.value)
      }
    },
  }
}
