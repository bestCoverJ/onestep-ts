import { onScopeDispose, shallowRef, ref } from 'vue'
import { subscribe } from '../database'
import { defaultSettings, getSettings, setSetting } from '../settings'
import type { SystemSettings } from '../settings'

export function useSystemSettings() {
  const settings = shallowRef(defaultSettings)
  const ready = ref(false)
  const error = ref('')
  let version = 0
  async function reload() {
    const current = ++version
    try {
      const result = await getSettings()
      if (version === current) {
        settings.value = result
        error.value = ''
        ready.value = true
      }
    } catch {
      if (version === current) error.value = '无法读取设置。'
    }
  }
  const stop = subscribe('settings', () => { void reload() })
  onScopeDispose(() => { stop(); version++ })
  void reload()

  async function change<K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) {
    error.value = ''
    try { await setSetting(key, value) } catch { error.value = '无法保存设置。' }
  }
  return { settings, ready, error, change }
}
