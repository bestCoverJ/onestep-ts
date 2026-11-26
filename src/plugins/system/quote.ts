import { computed } from 'vue'
import { fetchJSON, useCachedResource } from './useCachedResource'

export function useQuote() {
  return useCachedResource(computed(() => 'quote'), 60 * 60_000, async (signal) => {
    const raw = await fetchJSON(new URL('https://v1.hitokoto.cn/?encode=json&max_length=120'), signal) as {
      hitokoto?: string; from?: string; from_who?: string; uuid?: string;
    }
    if (typeof raw.hitokoto !== 'string' || !raw.hitokoto.trim() || raw.hitokoto.length > 300) throw new Error('一言数据无效。')
    const source = [...new Set([raw.from_who, raw.from].flatMap((value) =>
      typeof value === 'string' && value.trim() ? [value.trim()] : []))].join(' · ')
    const url = typeof raw.uuid === 'string' && /^[a-f0-9-]{36}$/i.test(raw.uuid)
      ? 'https://hitokoto.cn/?uuid=' + raw.uuid : 'https://hitokoto.cn/'
    return { text: raw.hitokoto, source, url }
  })
}
