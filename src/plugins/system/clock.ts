import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { useSystemSettings } from './useSystemSettings'
import { useSurfaceVisibility } from '../visibility'

export function useClock(format?: Readonly<Ref<boolean | undefined>>) {
  const { settings, ready, change, error } = useSystemSettings()
  const visible = useSurfaceVisibility()
  const now = ref(new Date())
  const formatter = computed(() => new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: format?.value ?? settings.value.clock12,
  }))
  const dateFormatter = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'full' })
  watch(visible, (shown, _, cleanup) => {
    if (!shown) return
    now.value = new Date()
    const timer = window.setInterval(() => { now.value = new Date() }, 1000)
    cleanup(() => window.clearInterval(timer))
  }, { immediate: true })
  return { now, time: computed(() => formatter.value.format(now.value)),
    date: computed(() => dateFormatter.format(now.value)), settings, ready, change, error }
}
