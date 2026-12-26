// Число заполненных страниц по указателю комплекта «Все 11 работ А4».
export const sheetPages = [1, 1, 1, 2, 4, 6, 3, 2, 2, 3, 5] as const
export function pageImage(work: number, page: number) {
  return './sheets/view/' + work + '-' + page + '.jpg'
}
