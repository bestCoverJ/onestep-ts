import { get } from '@/api/axios'
import type { iHitokoto, iHitokotoP } from '../interface'

export function getHitokoto(params: iHitokotoP) {
  return get<iHitokoto>('https://v1.hitokoto.cn/', params)
}
