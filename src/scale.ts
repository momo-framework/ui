export const spaces = ['none', 'xxs', 'xs', 'sm', 'md', 'lg', 'xl', 'xxl'] as const

export type Space = typeof spaces[number]

export const controlSizes = ['sm', 'md', 'lg'] as const

export type ControlSize = typeof controlSizes[number]

export const containerSizes = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl', 'prose', 'full'] as const

export type ContainerSize = typeof containerSizes[number]

export type Align = 'start' | 'center' | 'end' | 'stretch' | 'baseline'

export type Justify = 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly'
