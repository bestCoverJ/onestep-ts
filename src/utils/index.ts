export function useDebounce<Args extends unknown[]>(callback: (...args: Args) => void, delay = 200) {
  let timer: number | undefined

  function cancel() {
    window.clearTimeout(timer)
    timer = undefined
  }

  function schedule(...args: Args) {
    cancel()
    timer = window.setTimeout(() => {
      timer = undefined
      callback(...args)
    }, delay)
  }

  return { schedule, cancel }
}
