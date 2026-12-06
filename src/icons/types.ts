import type { Component } from 'vue'

export interface IconData {
  body: string
  viewBox: string
}

export interface IconifyIcon {
  body: string
  width?: number
  height?: number
  left?: number
  top?: number
}

export interface IconifyAlias extends Partial<IconifyIcon> {
  parent: string
  hFlip?: boolean
  vFlip?: boolean
  rotate?: number
}

export interface IconifyJSON {
  prefix?: string
  icons: Record<string, IconifyIcon>
  aliases?: Record<string, IconifyAlias>
  width?: number
  height?: number
}

export type IconCollection = Record<string, IconData | IconifyIcon> | IconifyJSON

export type IconProp = string | IconData | IconifyIcon

export type IconSource = IconProp | Component
