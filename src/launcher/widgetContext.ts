import { inject } from 'vue'
import type { InjectionKey, Ref } from 'vue'
import type { WidgetOptions } from './desktopLayout'

export const widgetOptionsKey: InjectionKey<Readonly<Ref<WidgetOptions>>> = Symbol('desktop widget options')
export const useWidgetOptions = () => inject(widgetOptionsKey)
