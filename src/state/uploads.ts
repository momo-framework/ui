import { computed, shallowReactive, shallowRef } from 'vue'
import type { ComputedRef, Ref } from 'vue'
import { onDispose } from '../composables/dispose.ts'

export type UploadState = 'waiting' | 'sending' | 'done' | 'failed' | 'canceled'

export interface Upload<Result = unknown> {
  readonly id: number
  readonly file: File
  state: UploadState
  progress: number
  result?: Result
  error?: unknown
}

export interface UploadTools {
  signal: AbortSignal
  progress: (percent: number) => void
}

export interface UploadQueue<Result> {
  uploads: Readonly<Ref<readonly Upload<Result>[]>>
  busy: ComputedRef<boolean>
  add: (files: Iterable<File>) => void
  cancel: (upload: Upload<Result>) => void
  retry: (upload: Upload<Result>) => void
  remove: (upload: Upload<Result>) => void
}

export function useUploads<Result>(send: (file: File, tools: UploadTools) => Promise<Result>, options: { parallel?: number } = {}): UploadQueue<Result> {
  const parallel = Math.max(1, options.parallel ?? 3)
  const uploads = shallowRef<Upload<Result>[]>([])
  const running = new Map<Upload<Result>, AbortController>()
  let made = 0

  async function run(upload: Upload<Result>): Promise<void> {
    const own = new AbortController()
    const current = () => running.get(upload) === own
    running.set(upload, own)
    Object.assign(upload, { state: 'sending', progress: 0, error: undefined })
    try {
      const result = await send(upload.file, {
        signal: own.signal,
        progress: (percent) => {
          if (current()) {
            upload.progress = Math.min(100, Math.max(0, percent))
          }
        },
      })
      if (current()) {
        Object.assign(upload, { state: 'done', progress: 100, result })
      }
    }
    catch (error) {
      if (current()) {
        Object.assign(upload, { state: 'failed', error })
      }
    }
    finally {
      if (current()) {
        running.delete(upload)
        next()
      }
    }
  }

  function next(): void {
    for (const upload of uploads.value) {
      if (running.size >= parallel) {
        return
      }
      if (upload.state === 'waiting') {
        void run(upload)
      }
    }
  }

  function stop(upload: Upload<Result>): void {
    const own = running.get(upload)
    running.delete(upload)
    own?.abort()
  }

  onDispose(() => [...running.keys()].forEach(stop))

  return {
    uploads,
    busy: computed(() => uploads.value.some(({ state }) => state === 'waiting' || state === 'sending')),
    add: (files) => {
      uploads.value = [...uploads.value, ...[...files].map(file => shallowReactive<Upload<Result>>({ id: ++made, file, state: 'waiting', progress: 0 }))]
      next()
    },
    cancel: (upload) => {
      if (upload.state === 'waiting' || upload.state === 'sending') {
        upload.state = 'canceled'
        stop(upload)
        next()
      }
    },
    retry: (upload) => {
      if (upload.state === 'failed' || upload.state === 'canceled') {
        Object.assign(upload, { state: 'waiting', progress: 0 })
        next()
      }
    },
    remove: (upload) => {
      uploads.value = uploads.value.filter(other => other !== upload)
      stop(upload)
      next()
    },
  }
}
