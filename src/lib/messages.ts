import en from '../locales/en.json'
import hy from '../locales/hy.json'
import ru from '../locales/ru.json'
import { languageOf } from './direction.ts'

export type MessageKey = keyof typeof en.momo
export type MessageParams = Record<string, string | number>
export interface Messages { momo: Record<MessageKey, string> }
export interface OwnMessages { momo: Partial<Record<MessageKey, string>> }
export type Catalogs = Readonly<Record<string, OwnMessages>>

export const messages: Record<'en' | 'ru' | 'hy', Messages> = { en, ru, hy }

export const fill = (message: string, params: MessageParams = {}): string => message.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match))

export function catalogOf<T extends OwnMessages>(code: string, catalogs: Readonly<Record<string, T>>): T | undefined {
  const own = (name: string) => (Object.hasOwn(catalogs, name) ? catalogs[name] : undefined)
  return own(code) ?? own(languageOf(code))
}

export function wordsIn(code: string, key: MessageKey, params?: MessageParams, catalogs: Catalogs = messages): string | undefined {
  const message = catalogOf(code, catalogs)?.momo[key]
  return message === undefined ? undefined : fill(message, params)
}
