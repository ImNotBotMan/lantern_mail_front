import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ApiError, profilesApi } from '../../api'
import type { ProfileUpdate } from '../../api'
import { friendsQueryKey } from '../friends/queryKeys'

const myProfileQueryKey = ['profile', 'me'] as const

/** Каталог меняется только с выкладкой сервера. */
const OPTIONS_STALE_TIME = 5 * 60 * 1000

export function useProfileOptions() {
  return useQuery({
    queryKey: ['profile', 'options'],
    queryFn: () => profilesApi.options(),
    staleTime: OPTIONS_STALE_TIME,
  })
}

export function useMyProfile() {
  return useQuery({ queryKey: myProfileQueryKey, queryFn: () => profilesApi.mine() })
}

export function useSaveProfile() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (changes: ProfileUpdate) => profilesApi.update(changes),
    onSuccess: async (saved) => {
      // Ответ запроса, ушедшего до сохранения, не должен вернуть на экран старую анкету
      await queryClient.cancelQueries({ queryKey: myProfileQueryKey })
      queryClient.setQueryData(myProfileQueryKey, saved)
    },
  })
}

/**
 * Анкета друга. Ключ — под корнем друзей: удаление из друзей сбрасывает и её. Кэш не
 * переживает экран: анкету могли закрыть, и прежняя не должна мелькнуть из памяти.
 */
export function useFriendProfile(username: string) {
  return useQuery({
    queryKey: [...friendsQueryKey, 'profile', username],
    queryFn: () => profilesApi.ofFriend(username),
    staleTime: 0,
    gcTime: 0,
    retry: (failures, error) => failures < 1 && !isUnavailable(error),
  })
}

export function isUnavailable(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}
