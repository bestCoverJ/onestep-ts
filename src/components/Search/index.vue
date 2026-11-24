<template>
  <div class="component-search flex flex-col gap-4 items-center justify-center  w-full md:w-full lg:w-2/3 xl:w-1/2">
    <DateTime class="col-span-3 md:col-span-4 lg:col-span-5"></DateTime>
    <n-auto-complete
      v-model:value="searchValue"
      size="large"
      placeholder=""
      clearable
      :loading="searchLoading"
      :options="searchOption"
      @select="onSelect"
    >
    </n-auto-complete>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { getSearchSug } from '@/api/url'
import DateTime from '@/components/DateTime/index.vue'
import { useDebounce } from '@/utils'

const searchValue = ref('')
const searchOption = ref<string[]>([])
const searchLoading = ref(false)

const search = useDebounce(async (query: string, signal: AbortSignal) => {
  const suggestions = await getSearchSug(query, signal).catch(() => [])
  if (signal.aborted) return
  searchOption.value = [...new Set([query, ...suggestions])]
  searchLoading.value = false
}, 500)

watch(searchValue, (query, _previousQuery, onCleanup) => {
  searchOption.value = query ? [query] : []
  searchLoading.value = !!query
  if (!query) return

  const request = new AbortController()
  search.schedule(query, request.signal)
  onCleanup(() => {
    search.cancel()
    request.abort()
  })
})

const onSelect = (value: string) => {
  const url = new URL('https://www.baidu.com/s')
  url.searchParams.set('wd', value)
  window.open(url, '_blank', 'noopener,noreferrer')
}
</script>

<style lang="scss">
.component-search {
  .n-input {
    height: 3rem;
    background: rgba(255, 255, 255, 0.7);
    backdrop-filter: blur(20px);

    .n-input__input {
      .n-input__input-el {
        font-size: 20px;
        height: 3rem;
      }
    }
  }
}
</style>
