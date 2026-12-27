export const stampGenerationPaths = {
  collection: '/collection',
  new: '/collection/new',
  one: (id: string) => `/collection/new/${id}`,
} as const
