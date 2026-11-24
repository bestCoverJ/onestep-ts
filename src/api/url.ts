type SuggestionCallback = `oneStepSearchSuggestion${number}`

declare global {
  interface Window {
    [callback: SuggestionCallback]: ((data: unknown) => void) | undefined
  }
}

let nextCallbackId = 0

export function getSearchSug(query: string, signal: AbortSignal): Promise<string[]> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason)
      return
    }

    const callback: SuggestionCallback = `oneStepSearchSuggestion${++nextCallbackId}`
    const url = new URL('https://suggestion.baidu.com/su')
    url.searchParams.set('wd', query)
    url.searchParams.set('cb', callback)

    const script = document.createElement('script')
    script.src = url.toString()

    const timeout = window.setTimeout(() => fail(new Error('搜索联想请求超时')), 8000)

    function cleanup() {
      window.clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
      script.remove()
      delete window[callback]
    }

    function fail(error: unknown) {
      cleanup()
      reject(error)
    }

    function abort() {
      fail(signal.reason)
    }

    window[callback] = (data) => {
      cleanup()
      const suggestions = (data as { s?: unknown } | null)?.s
      resolve(Array.isArray(suggestions) ? suggestions.filter((item) => typeof item === 'string') : [])
    }
    script.onerror = () => fail(new Error('搜索联想加载失败'))
    signal.addEventListener('abort', abort, { once: true })
    document.head.append(script)
  })
}
