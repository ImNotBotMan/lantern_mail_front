import { api } from '../client'
import type { CurrentWorldEvent } from '../types'

export const worldEventApi = {
  current(): Promise<CurrentWorldEvent> {
    return api.request<CurrentWorldEvent>('GET', '/world-event')
  },
}
