import { inject } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import type { WidgetOptions } from './desktopLayout'

export const widgetOptionsKey: InjectionKey<Readonly<Ref<WidgetOptions>>> = Symbol('desktop widget options')
export const widgetPreviewKey: InjectionKey<boolean> = Symbol('widget library preview')
export const useWidgetOptions = () => inject(widgetOptionsKey)
