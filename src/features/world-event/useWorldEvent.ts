import { useQuery } from '@tanstack/react-query'

import { worldEventApi } from '../../api'

/**
 * Событие мира, общее для всех. Меняется раз в 12 часов, но когда именно, сервер не говорит,
 * поэтому спрашиваем при каждом входе на стол и возврате на вкладку.
 */
export function useWorldEvent() {
  return useQuery({
    queryKey: ['world-event'],
    queryFn: () => worldEventApi.current(),
    select: (data) => data.event,
    staleTime: 0,
  })
}
