export interface IconSet {
  icons: Record<string, { body: string, left?: number, top?: number, width?: number, height?: number }>
  aliases?: Record<string, { parent: string }>
  width?: number
  height?: number
}

export interface IconList {
  set: string
  export: string
  icons: Record<string, string>
}

export function iconsSource(list: IconList, set: IconSet): string
export function buildIcons(dir: string, options?: { check?: boolean }): string
