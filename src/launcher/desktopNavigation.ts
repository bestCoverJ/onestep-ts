import type { InjectionKey } from 'vue'
import type { SurfaceKey } from './contract'

export interface DesktopEditTarget { group?: string; shortcut?: SurfaceKey }
export type OpenDesktopEditor = (target?: DesktopEditTarget, origin?: HTMLElement) => void
export const openDesktopEditorKey: InjectionKey<OpenDesktopEditor> = Symbol('add desktop item')
