import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const stylesDir = join(process.cwd(), 'src/styles')

export interface Sheet {
  file: string
  css: string
}

export const sheets: Sheet[] = readdirSync(stylesDir, { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.css'))
  .sort()
  .map(file => ({ file, css: readFileSync(join(stylesDir, file), 'utf8') }))

export const allCss = sheets.map(sheet => sheet.css).join('\n')

export const sheet = (file: string): string => sheets.find(s => s.file === file)?.css ?? ''
