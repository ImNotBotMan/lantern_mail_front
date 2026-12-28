import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { blocksApi } from '../../api'
import { chatsQueryKey } from '../chats/queryKeys'
import { friendsQueryKey } from '../friends/queryKeys'
import { lettersQueryKey, stampsQueryKey } from '../letters/queryKeys'

const blocksQueryKey = ['blocks'] as const

/** Кого заблокировал я. Встречные блокировки сервер не показывает. */
export function useBlockedUsers() {
  return useQuery({ queryKey: blocksQueryKey, queryFn: () => blocksApi.list() })
}

function useBlocksMutation(mutationFn: (username: string) => Promise<void>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    // Сервер рвёт дружбу, отменяет письма в пути и возвращает марки: устаревает всё это сразу.
    onSettled: () =>
      Promise.all(
        [blocksQueryKey, friendsQueryKey, chatsQueryKey, lettersQueryKey, stampsQueryKey].map(
          (queryKey) => queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

export function useBlock() {
  return useBlocksMutation((username) => blocksApi.block(username))
}

export function useUnblock() {
  return useBlocksMutation((username) => blocksApi.unblock(username))
}
