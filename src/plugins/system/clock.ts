import { computed, ref, watch } from 'vue'
import { useWidgetOptions } from '@/launcher/widgetContext'
import { useSystemSettings } from './useSystemSettings'
import { useSurfaceVisibility } from '../visibility'

export function clockParts(now: Date, twelve: boolean) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const hour = now.getHours(), minute = now.getMinutes(), second = now.getSeconds()
  const minutes = minute + second / 60
  const offset = -now.getTimezoneOffset()
  return {
    time: pad(twelve ? hour % 12 || 12 : hour) + ':' + pad(minute), seconds: pad(second),
    period: twelve ? (hour < 12 ? '上午' : '下午') : '',
    date: (now.getMonth() + 1) + ' 月 ' + now.getDate() + ' 日',
    day: '日一二三四五六'[now.getDay()], year: now.getFullYear(),
    zone: 'UTC' + (offset >= 0 ? '+' : '−') + pad(Math.floor(Math.abs(offset) / 60)) + ':' + pad(Math.abs(offset) % 60),
    angles: [(hour % 12 + minutes / 60) * 30, minutes * 6, second * 6],
  }
}

export function useClock() {
  const { settings } = useSystemSettings()
  const options = useWidgetOptions()
  const visible = useSurfaceVisibility()
  const now = ref(new Date())
  const seconds = computed(() => settings.value.seconds)
  const analog = computed(() => (options?.value.clockFace ?? settings.value.clockFace) === 'analog')
  const parts = computed(() => clockParts(now.value, options?.value.clock12 ?? settings.value.clock12))
  watch([visible, seconds], ([shown, tick], _, cleanup) => {
    if (!shown) return
    const period = tick ? 1000 : 60000
    let timer: number
    function sync() {
      now.value = new Date()
      timer = window.setTimeout(sync, period - Date.now() % period + 5)
    }
    sync()
    cleanup(() => window.clearTimeout(timer))
  }, { immediate: true })
  return { parts, seconds, analog }
}
