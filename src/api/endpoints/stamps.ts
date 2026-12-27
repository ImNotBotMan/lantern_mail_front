import { api } from '../client'
import type { GenerationQuota, Stamp, StampGeneration, StampGenerationCreate } from '../types'

export const stampsApi = {
  /**
   * Каталог марок с остатками текущего пользователя. Сервер отдаёт весь каталог сразу:
   * виды с нулевым остатком тоже в ответе, «закончилось» решает клиент.
   */
  list(): Promise<Stamp[]> {
    return api.request<Stamp[]>('GET', '/stamps')
  },
  generationQuota(): Promise<GenerationQuota> {
    return api.request<GenerationQuota>('GET', '/stamps/generations/quota')
  },
  /** Ставит в очередь и отвечает сразу (`pending`): результат приносит `generation`. */
  startGeneration(data: StampGenerationCreate): Promise<StampGeneration> {
    return api.request<StampGeneration>('POST', '/stamps/generations', { body: data })
  },
  generation(id: string): Promise<StampGeneration> {
    return api.request<StampGeneration>('GET', `/stamps/generations/${id}`)
  },
  /** Черновик становится маркой в коллекции. Повтор безопасен: вернётся та же марка. */
  publishGeneration(id: string): Promise<Stamp> {
    return api.request<Stamp>('POST', `/stamps/generations/${id}/publish`)
  },
}
