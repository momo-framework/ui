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

export type IconProp = string | IconData | IconifyIcon

export type IconSource = IconProp | Component
