import { motionEnter as enter, motionLeave as leave, motionPreset } from '@momo-framework/motion'
import type { MotionPreset, MotionSettings, PresetInput } from '@momo-framework/motion'

export type OverlayKind = 'dialog' | 'sheet' | 'menu' | 'popover' | 'select' | 'tooltip' | 'toast' | 'aside'

export interface OverlayContext {
  kind: OverlayKind
  placement?: string
  position?: string
}

export type OverlayMotion = Partial<Record<OverlayKind, PresetInput | false>>

const SHEET: Record<string, string> = { end: 'slide-start', start: 'slide-end', right: 'slide-left', left: 'slide-right' }

function origin(placement = 'bottom-start'): string {
  const [side, align = 'center'] = placement.split('-')
  const across: Record<string, string> = { start: '0%', end: '100%', center: '50%' }
  const facing: Record<string, string> = { bottom: '0%', top: '100%', right: '0%', left: '100%' }
  return side === 'left' || side === 'right' ? `${facing[side]} ${across[align]}` : `${across[align]} ${facing[side as string]}`
}

function popup(scale: number, shift: number): MotionPreset {
  return {
    from: ({ placement }) => ({
      opacity: 0,
      scale,
      y: placement?.startsWith('top') ? shift : -shift,
      transformOrigin: origin(placement),
    }),
    pace: 'fast',
  }
}

const TOOLTIP: MotionPreset = { from: { opacity: 0 }, pace: 'fast' }
const POPUP = popup(0.95, 6)

const ASIDE: MotionPreset = {
  from: { width: 0, opacity: 0 },
  to: ({ element }) => ({ width: (element as HTMLElement).offsetWidth }),
  leave: { width: 0, opacity: 0 },
}

const TOAST_LEAVE: MotionPreset = {
  from: {},
  leave: { opacity: 0, height: 0, paddingBlock: 0, marginBlock: 0, overflow: 'hidden' },
  pace: 'normal',
}

function presetFor(context: OverlayContext): PresetInput {
  switch (context.kind) {
    case 'dialog':
      return 'scale'
    case 'sheet':
      return SHEET[context.position ?? 'end'] ?? 'slide-start'
    case 'tooltip':
      return TOOLTIP
    case 'aside':
      return ASIDE
    case 'toast':
      return context.placement?.startsWith('top') ? 'fade-down' : 'fade-up'
    default:
      return POPUP
  }
}

function partsOf(element: Element, kind: OverlayKind): { backdrop?: Element, panel: Element } {
  if (kind !== 'dialog' && kind !== 'sheet') {
    return { panel: element }
  }
  return {
    backdrop: element.querySelector(':scope > [data-part="backdrop"]') ?? undefined,
    panel: element.querySelector(':scope > [data-part="panel"]') ?? element,
  }
}

export function checkOverlayMotion(motion: OverlayMotion, own: Record<string, MotionPreset> = {}): OverlayMotion {
  for (const preset of Object.values(motion)) {
    if (typeof preset === 'string' && !Object.hasOwn(own, preset)) {
      motionPreset(preset)
    }
  }
  return motion
}

async function play(way: typeof enter, element: Element, context: OverlayContext, motion: OverlayMotion, settings?: MotionSettings): Promise<void> {
  const own = motion[context.kind]
  if (own === false) {
    return
  }
  const { backdrop, panel } = partsOf(element, context.kind)
  const preset = own ?? (way === leave && context.kind === 'toast' ? TOAST_LEAVE : presetFor(context))
  await Promise.all([
    backdrop ? way(backdrop, 'fade', { settings }) : undefined,
    way(panel, preset, { placement: context.placement, settings }),
  ])
}

export function overlayEnter(element: Element, context: OverlayContext, motion: OverlayMotion = {}, settings?: MotionSettings): Promise<void> {
  return play(enter, element, context, motion, settings)
}

export function overlayLeave(element: Element, context: OverlayContext, motion: OverlayMotion = {}, settings?: MotionSettings): Promise<void> {
  return play(leave, element, context, motion, settings)
}
