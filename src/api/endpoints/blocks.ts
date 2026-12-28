import { api } from '../client'
import type { BlockedUser } from '../types'

export const blocksApi = {
  list(): Promise<BlockedUser[]> {
    return api.request<BlockedUser[]>('GET', '/blocks')
  },

  block(username: string): Promise<void> {
    return api.request<void>('PUT', `/blocks/${encodeURIComponent(username)}`)
  },

  unblock(username: string): Promise<void> {
    return api.request<void>('DELETE', `/blocks/${encodeURIComponent(username)}`)
  },
}
