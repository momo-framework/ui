import { getCurrentInstance, hasInjectionContext, inject } from 'vue'
import type { App } from 'vue'
import { CONFIG, createConfig } from '../config.ts'
import type { MomoUIConfig } from '../config.ts'
import type { Translator } from '../i18n.ts'

const alone = new WeakMap<App, MomoUIConfig>()
const endings = new WeakMap<MomoUIConfig, Set<() => void>>()
const installed: MomoUIConfig[] = []
const onPage = typeof document !== 'undefined'

let loose: MomoUIConfig | undefined

export function bindConfig(app: App, config: MomoUIConfig): void {
  if (onPage) {
    installed.push(config)
  }
  app.onUnmount(() => {
    endings.get(config)?.forEach(end => end())
    endings.delete(config)
    const at = installed.indexOf(config)
    if (at >= 0) {
      installed.splice(at, 1)
    }
  })
}

export function whenGone(config: MomoUIConfig, end: () => void): void {
  const known = endings.get(config) ?? new Set()
  known.add(end)
  endings.set(config, known)
}

function configOf(app: App): MomoUIConfig {
  const known = alone.get(app)
  if (known) {
    return known
  }
  const config = createConfig()
  alone.set(app, config)
  bindConfig(app, config)
  return config
}

function outside(): MomoUIConfig {
  if (!onPage) {
    return createConfig()
  }
  loose ??= createConfig()
  return installed.at(-1) ?? loose
}

export function useConfig(): MomoUIConfig {
  const given = hasInjectionContext() ? inject(CONFIG, null) : null
  if (given) {
    return given
  }
  const app = getCurrentInstance()?.appContext.app
  return app ? configOf(app) : outside()
}

export function perApp<T extends object>(create: (config: MomoUIConfig) => T): (config?: MomoUIConfig) => T {
  const kept = new WeakMap<MomoUIConfig, T>()
  return (config = useConfig()) => {
    const known = kept.get(config)
    if (known) {
      return known
    }
    const made = create(config)
    kept.set(config, made)
    return made
  }
}

export function useT(): Translator['t'] {
  const config = useConfig()
  return (key, params) => config.i18n.t(key, params)
}
