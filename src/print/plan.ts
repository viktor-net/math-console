import { chapterFiles } from '../course/originals.ts'
import type { ReviewKey } from '../course/reviews.ts'
import { sheetPages } from '../sheets.ts'

export type Part = {
  title: string
  chapter?: number
  review?: ReviewKey
  kind: 'map' | 'notation' | 'exam' | 'theory' | 'solution' | 'lab' | 'code' | 'original' | 'sheets'
  file?: string
  pages?: number
}

export type Entry = Part & { start: number; pages: number }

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
