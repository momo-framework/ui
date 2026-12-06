import type { Component } from 'vue'
import { components } from '../src/index.ts'

export const kit = components as unknown as Record<string, Component>

export const docs = (component: string) => ({ docs: { description: { component } } })

export const note = (story: string) => ({ docs: { description: { story } } })
