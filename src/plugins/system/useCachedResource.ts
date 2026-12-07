import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { useSurfaceVisibility } from '../visibility'

interface Cache<T> { value: T; time: number }

export async function fetchJSON(url: URL, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]) })
  if (!response.ok) throw new Error('服务暂时不可用。')
  return response.json()
}

export function useCachedResource<T>(
  key: Readonly<Ref<string | undefined>>, maxAge: number, fetchValue: (signal: AbortSignal) => Promise<T>,
  persist?: Readonly<Ref<boolean>>,
) {
  const visible = useSurfaceVisibility()
  const result = shallowRef<Cache<T>>()
  const loading = ref(false)
  const error = ref('')
  const stale = ref(false)
  let controller: AbortController | undefined
  let resultKey: string | undefined

  async function load(force = false) {
    controller?.abort()
    loading.value = false
    if (!key.value) {
      resultKey = undefined
      result.value = undefined
      error.value = ''
      stale.value = false
      return
    }
    if (!visible.value) return
    const shouldPersist = persist?.value !== false
    const storageKey = 'onestep.cache.' + key.value
    let cached = resultKey === storageKey ? result.value : undefined
    try {
      const raw = shouldPersist && !cached ? localStorage.getItem(storageKey) : null
      const saved = raw ? JSON.parse(raw) as Partial<Cache<T>> | null : null
      if (saved?.value != null && typeof saved.time === 'number' && Number.isFinite(saved.time)
        && saved.time >= 0 && saved.time <= Date.now()) cached = { value: saved.value, time: saved.time }
    } catch { /* Storage can be unavailable. */ }
    resultKey = storageKey
    result.value = cached
    error.value = ''
    stale.value = !!cached && Date.now() - cached.time >= maxAge
    if (!force && cached && !stale.value) return

    const request = new AbortController()
    controller = request
    loading.value = true
    try {
      const value = await fetchValue(request.signal)
      if (request.signal.aborted) return
      result.value = { value, time: Date.now() }
      stale.value = false
      if (shouldPersist) {
        try { localStorage.setItem(storageKey, JSON.stringify(result.value)) } catch { /* Cache is optional. */ }
      }
    } catch {
      if (!request.signal.aborted) error.value = '服务暂时无法连接，可稍后重试。'
    } finally {
      if (controller === request) loading.value = false
    }
  }
  watch([key, visible, () => persist?.value], () => { void load() }, { immediate: true })
  onScopeDispose(() => controller?.abort())
  return { result, loading, error, stale, refresh: () => load(true) }
}
