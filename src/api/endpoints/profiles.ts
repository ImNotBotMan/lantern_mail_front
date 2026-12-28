import { api } from '../client'
import type { OwnProfile, ProfileOptions, ProfileUpdate, PublicProfile } from '../types'

export const profilesApi = {
  options(): Promise<ProfileOptions> {
    return api.request<ProfileOptions>('GET', '/profile-options')
  },

  mine(): Promise<OwnProfile> {
    return api.request<OwnProfile>('GET', '/users/me/profile')
  },

  update(changes: ProfileUpdate): Promise<OwnProfile> {
    return api.request<OwnProfile>('PATCH', '/users/me/profile', { body: changes })
  },

  /** 404 — анкета закрыта, пуста или человек не в друзьях: причину сервер не раскрывает. */
  ofFriend(username: string): Promise<PublicProfile> {
    return api.request<PublicProfile>('GET', `/users/${encodeURIComponent(username)}/profile`)
  },
}
