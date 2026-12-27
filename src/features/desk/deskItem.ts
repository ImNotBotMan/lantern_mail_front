const ATTRIBUTE = 'data-desk-item'

/** Метка того, что на столе двигается само по себе: по ней `DeskMotion` узнаёт «до» и «после». */
export function deskItem(key: string) {
  return { [ATTRIBUTE]: key }
}
deskItem.attribute = ATTRIBUTE

/** Ключи писем: одно письмо в разных зонах — разные вещи на столе. */
export const deskKeys = {
  flying: (id: string) => `flying:${id}`,
  top: (id: string) => `top:${id}`,
  under: (id: string) => `under:${id}`,
}
