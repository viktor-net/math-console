// В каждой паре указано число страниц лекции и практического задания.
const originals = [
  ['01-functional', 14, 1],
  ['02-pde', 5, 1],
  ['03-probability', 19, 1],
  ['04-statistics', 9, 1],
  ['05-linear-algebra', 20, 1],
  ['06-approximation', 6, 2],
  ['07-nonlinear', 3, 1],
  ['08-minimum', 8, 2],
  ['09-search', 18, 2],
  ['10-constraints', 27, 3],
  ['11-populations', 8, 2],
  ['12-economics', 13, 0],
] as const

export type Original = { file: string; title: string; pages: number }

export function chapterFiles(n: number) {
  const [name, lecture, practice] = originals[n - 1]
  const files: Original[] = [{ file: `lecture-${name}.pdf`, title: 'Лекция', pages: lecture }]
  if (practice) files.push({ file: `practice-${name}.pdf`, title: 'Задание', pages: practice })
  if (n === 1) files.push({ file: 'problems-fan.pdf', title: 'Задачник', pages: 36 })
  return files
}

export function originalPage(file: string, page: number) {
  return `./materials/${file.slice(0, -4)}/${page}.webp`
}
