export function isUpwardGesture(x: number, y: number, threshold: number) {
  return -y >= threshold && -y >= 1.35 * Math.abs(x)
}

export function trackTaskPointer(onDrag: (x: number, y: number) => void) {
  let origin: { id: number; x: number; y: number } | undefined
  let skipClick = false

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !(event.currentTarget instanceof HTMLElement)) return
    origin = { id: event.pointerId, x: event.clientX, y: event.clientY }
    skipClick = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function move(event: PointerEvent) {
    if (origin?.id === event.pointerId && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 8) {
      skipClick = true
    }
  }

  function end(event: PointerEvent) {
    if (origin?.id !== event.pointerId) return
    const x = event.clientX - origin.x
    const y = event.clientY - origin.y
    move(event)
    origin = undefined
    if (skipClick) onDrag(x, y)
  }

  function cancel(event: PointerEvent) {
    if (origin?.id === event.pointerId) origin = undefined
  }

  function click(event: MouseEvent) {
    const useClick = event.detail === 0 || !skipClick
    skipClick = false
    return useClick
  }

  return { start, move, end, cancel, click }
}
