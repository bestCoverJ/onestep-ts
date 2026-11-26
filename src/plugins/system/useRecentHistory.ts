import { onScopeDispose, ref } from 'vue'
import { subscribe } from '../database'
import { getHistory } from '../history'
import type { History } from '../history'

export function useRecentHistory() {
  const history = ref<History>({ enabled: true, entries: [] })
  const error = ref('')
  const ready = ref(false)
  const saving = ref(false)
  let version = 0

  async function load() {
    const current = ++version
    try {
      const result = await getHistory()
      if (version === current) { history.value = result; ready.value = true; error.value = '' }
    } catch {
      if (version === current) error.value = '无法读取最近打开。'
    }
  }

  async function run(operation: () => Promise<void>) {
    if (saving.value) return false
    saving.value = true
    try {
      await operation()
      await load()
      return true
    } catch {
      error.value = '无法保存最近打开。'
      return false
    } finally { saving.value = false }
  }

  const stop = subscribe('history', () => { void load() })
  onScopeDispose(() => { stop(); version++ })
  void load()

  return { history, ready, error, saving, run }
}
