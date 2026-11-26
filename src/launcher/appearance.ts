import type { InjectionKey, Ref } from 'vue'
import blueDunes from '../../docs/assets/onestep-wallpaper-blue-dunes.jpg'
import champagneFolds from '../../docs/assets/onestep-wallpaper-champagne-folds.jpg'
import mistCoast from '../../docs/assets/onestep-wallpaper-mist-coast.jpg'

export const wallpapers = {
  'blue-dunes': { label: '蓝色沙丘', url: blueDunes },
  'champagne-folds': { label: '香槟叠影', url: champagneFolds },
  'mist-coast': { label: '雾岬', url: mistCoast },
} as const

export type Wallpaper = keyof typeof wallpapers
export type Theme = 'light' | 'dark'
export type ThemePreference = 'system' | Theme
export type Transparency = 'low' | 'standard' | 'high'

export const appearanceKey: InjectionKey<Readonly<Ref<Theme>>> = Symbol('workspace appearance')
