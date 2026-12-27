import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { stampsApi } from '../../api'
import type { StampGeneration, StampGenerationCreate } from '../../api'
import { stampsQueryKey } from '../letters/queryKeys'

const generationsQueryKey = ['stampGenerations'] as const
const quotaQueryKey = [...generationsQueryKey, 'quota'] as const
const generationQueryKey = (id: string) => [...generationsQueryKey, 'one', id] as const

/** Картинка рисуется 10–30 секунд: чаще спрашивать незачем. */
const POLL_MS = 2000

export function useGenerationQuota() {
  return useQuery({
    queryKey: quotaQueryKey,
    queryFn: () => stampsApi.generationQuota(),
    // Сбой и отказ возвращают попытку уже после старта: остаток из кэша тогда врёт.
    refetchOnMount: 'always',
  })
}

/** Генерация по id: пока она рисуется, спрашиваем снова сами. */
export function useGeneration(id: string | null) {
  return useQuery({
    queryKey: generationQueryKey(id ?? ''),
    queryFn: () => stampsApi.generation(id ?? ''),
    enabled: id !== null,
    refetchInterval: (query) => (query.state.data?.status === 'pending' ? POLL_MS : false),
  })
}

export function useStartGeneration() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: StampGenerationCreate) => stampsApi.startGeneration(data),
    onSuccess: (generation) =>
      queryClient.setQueryData(generationQueryKey(generation.id), generation),
    // Отказ по квоте — тоже повод перечитать её: у клиента она устарела.
    onSettled: () => queryClient.invalidateQueries({ queryKey: quotaQueryKey }),
  })
}

export function usePublishGeneration(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => stampsApi.publishGeneration(id),
    onSuccess: (stamp) => {
      queryClient.setQueryData<StampGeneration>(
        generationQueryKey(id),
        (current) => current && { ...current, status: 'published', stamp_id: stamp.id },
      )
      return queryClient.invalidateQueries({ queryKey: stampsQueryKey })
    },
    onError: () => queryClient.invalidateQueries({ queryKey: generationQueryKey(id) }),
  })
}
