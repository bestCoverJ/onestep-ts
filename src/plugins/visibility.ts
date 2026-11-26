import { computed, inject } from 'vue'
import type { InjectionKey, Ref } from 'vue'

export const surfaceVisibility: InjectionKey<Readonly<Ref<boolean>>> = Symbol('surface visibility')

export function useSurfaceVisibility() {
  return inject(surfaceVisibility, computed(() => true))
}
