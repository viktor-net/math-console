import { chapterFiles } from '../course/originals.ts'
import { reviewModes, type ReviewChapter, type ReviewKey } from '../course/reviews.ts'
import { reviewSheets } from '../course/reviewTasks.ts'
import { modes } from '../dialogTabs.ts'
import { sheetPages } from '../sheets.ts'

export type Part = {
  title: string
  chapter?: number
  review?: ReviewKey
  kind: 'map' | 'notation' | 'sources' | 'theory' | 'solution' | 'lab' | 'code' | 'original' | 'sheets'
  file?: string
  pages?: number
}

export type Entry = Part & { start: number; pages: number }
export type IndexPage = { kind: 'contents' | 'materials'; entries: Entry[] }

export function reviewParts(chapter: ReviewChapter): Part[] {
  const review = chapter.key
  return [
    ...reviewModes.map((kind) => ({ kind, title: modes[kind], review })),
    { kind: 'sheets', title: 'Чистовые листы', review, pages: reviewSheets(chapter).length },
  ]
}

export function chapterParts(n: number, hasLab: boolean): Part[] {
  const parts: Part[] = [{ kind: 'theory', title: 'Теория' }]
  const pages = sheetPages[n - 1]
  if (pages) parts.push({ kind: 'solution', title: 'Решение' })
  if (hasLab) {
    parts.push({ kind: 'lab', title: 'Расчёт' }, { kind: 'code', title: 'Исходный код' })
  }
  for (const doc of chapterFiles(n)) parts.push({ kind: 'original', ...doc })
  if (pages) parts.push({ kind: 'sheets', title: 'Чистовые листы', file: n + '.pdf', pages })
  return parts.map((part) => ({ ...part, chapter: n }))
}
