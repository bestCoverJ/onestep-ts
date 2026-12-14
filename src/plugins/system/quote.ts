import { computed, shallowRef, watch } from 'vue'
import { fetchJSON, useCachedResource } from './useCachedResource'

// Keep the visible quote available when a card opens its view without persistent storage.
const lastQuote = shallowRef<{time:number; value:{text:string; source:string; url:string}}>()
export function useQuote() {
  const resource = useCachedResource(computed(() => 'quote'), 60 * 60_000, async (signal) => {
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
  watch(resource.result, cached => {
    if (cached && (!lastQuote.value || lastQuote.value.time <= cached.time)) lastQuote.value = cached
  }, { immediate: true })
  return { ...resource, result: lastQuote }
}
