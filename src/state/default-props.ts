import type { ButtonProps } from '../components/Button.vue'
import type { Align, ContainerSize, ControlSize, Justify, Space } from '../scale.ts'
import type { Tone } from './toast.ts'

interface Sized {
  size?: ControlSize
}

export interface DefaultProps {
  Avatar: { size?: 'sm' | 'md' | 'lg' | 'xl' }
  Button: Pick<ButtonProps, 'variant' | 'tone' | 'size'>
  Card: { variant?: 'outlined' | 'elevated' | 'filled', padding?: Space, orientation?: 'vertical' | 'horizontal', interactive?: boolean, as?: string | object }
  Checkbox: Sized
  ColorPicker: Sized
  Combobox: Sized
  Container: { as?: string, size?: ContainerSize, padding?: Space, fill?: boolean }
  DatePicker: Sized
  DateRangePicker: Sized
  DurationInput: Sized
  FileUpload: Sized
  Grid: { as?: string, columns?: number | string, min?: string, fit?: boolean, gap?: Space, rowGap?: Space, align?: Align }
  Input: Sized
  NumberInput: { size?: ControlSize, controls?: boolean }
  PinInput: Sized
  RadioGroup: Sized
  Rating: Sized
  SegmentedControl: Sized
  Select: Sized
  Slider: Sized
  Split: { as?: string, side?: 'start' | 'end', asideWidth?: string, contentMin?: string, gap?: Space, align?: 'start' | 'center' | 'end' | 'stretch', sticky?: boolean, fill?: boolean }
  Stack: { as?: string, direction?: 'column' | 'row' | 'column-reverse' | 'row-reverse', gap?: Space, align?: Align, justify?: Justify, wrap?: boolean, inline?: boolean, grow?: boolean }
  Switch: Sized
  Tag: { tone?: Tone, size?: 'sm' | 'md' }
  TagsInput: Sized
  Textarea: Sized
  TimePicker: Sized
  TimeRangePicker: Sized
  ToggleButton: { size?: ControlSize, tone?: Tone }
  Tree: Sized
}
