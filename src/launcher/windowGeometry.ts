import type { SurfaceKey, WindowSize } from './contract'

function preset(width: number, height: number, minWidth: number, minHeight: number) {
  return { initial: { width, height }, minimum: { width: minWidth, height: minHeight } }
}

export const windowPresets: Partial<Record<SurfaceKey, ReturnType<typeof preset>>> = {
  'onestep.search:main': preset(482, 164, 380, 164),
  'onestep.bookmarks:main': preset(948, 590, 480, 410),
  'onestep.weather:main': preset(600, 612, 440, 480),
  'onestep.clock:main': preset(544, 318, 500, 318),
  'onestep.quote:main': preset(544, 232, 420, 232),
  'onestep.recent:main': preset(614, 562, 420, 380),
  'onestep.host:market': preset(948, 570, 500, 420),
  'onestep.host:settings': preset(1040, 624, 540, 430),
}

const fallback = preset(680, 495, 360, 260)

export function windowPreset(key: SurfaceKey) {
  return windowPresets[key] ?? fallback
}

export function fitWindow(size: WindowSize, minimum: WindowSize, available?: WindowSize): WindowSize {
  return {
    width: Math.min(available?.width ?? Infinity, Math.max(minimum.width, size.width)),
    height: Math.min(available?.height ?? Infinity, Math.max(minimum.height, size.height)),
  }
}

export function canSplitWindow(area: WindowSize, minimum: WindowSize) {
  // 8px at both edges and between the two windows.
  return (area.width - 24) / 2 >= minimum.width && area.height - 16 >= minimum.height
}
