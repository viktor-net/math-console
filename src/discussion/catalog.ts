import { link } from '../routes.ts'
import entries from './questions.json' with { type: 'json' }
import { chapterFiles, type Original } from '../course/originals.ts'

export const kinds = {
  М: 'Утверждение',
  Ф: 'Формула',
  З: 'Знаки и индексы',
  Д: 'Условие задания',
}
export const versions = {
  В: 'Без изменений',
  Ч: 'Частично совпадает',
  И: 'Изменено в веб-версии',
  Н: 'Нет фрагмента',
}
export const related = {
  notation: { label: 'Нотация', href: link(10, 'notation'), hint: 'Искать «опечатка» в словаре' },
  lab: { label: 'Расчёт', href: link(10, 'lab'), hint: 'Расхождение в способе 13 под таблицей раскроя' },
}
// Номер задаётся один раз для всего списка и сохраняется при фильтрации.
export const questions = entries.map((item, index) => ({ ...item, number: index + 1 }))
export type Item = (typeof questions)[number]
type DocumentInfo = { key: string; label: string; material: Original }
export const documents: DocumentInfo[] = [
  ...Array.from({ length: 12 }, (_, i) => ({
    key: 'l' + (i + 1),
    label: 'Лекция ' + (i + 1),
    material: chapterFiles(i + 1)[0],
  })),
  ...Array.from({ length: 11 }, (_, i) => ({
    key: 'p' + (i + 1),
    label: 'Задание ' + (i + 1),
    material: chapterFiles(i + 1)[1],
  })),
  { key: 'book', label: 'Задачник', material: chapterFiles(1)[2] },
  {
    key: 'program',
    label: 'Программа экзамена',
    material: { title: 'Программа', file: 'program.pdf', pages: 2 },
  },
  {
    key: 'questions',
    label: 'Вопросы и литература',
    material: { title: 'Вопросы', file: 'questions.pdf', pages: 2 },
  },
]
export const bySource = new Map(documents.map((d) => [d.key, d]))
// Страницы Word и PDF могут не совпадать. У лекции 5 оригинал только в PDF.
export function originalClips(item: Item) {
  return item.word.length ? item.word : item.clips
}

export function locationLabel(item: Item) {
  const pages = [...new Set(originalClips(item).map((clip) => clip.page))]
  const parallel = item.parallel ? ' (также в лекции 3)' : ''
  return bySource.get(item.source)!.label + ', с. ' + pages.join(', ') + parallel + '. ' + item.place
}

export function comparison(item: Item) {
  // Парные ** отмечают соответствующие фрагменты исходной и исправленной записей.
  return [
    { label: 'Было', parts: item.statement.split('**') },
    { label: 'В веб-версии', parts: item.revision.split('**') },
  ]
}

export function discussionText(items: Item[]) {
  return items
    .map((item) => {
      return [
        item.number + '. ' + locationLabel(item),
        ...comparison(item).map(({ label, parts }) => label + ' — ' + parts.join('')),
        item.reason,
        item.question,
      ].join('\n')
    })
    .join('\n\n')
}

function normalized(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, ' ')
}

export const variantCount = questions.filter((q) => q.variant === 2).length
const index = new Map<string, string>()
export function filterQuestions({
  source,
  kind,
  web,
  query,
  view,
  focus,
}: {
  source: string
  kind: string
  web: string
  query: string
  view?: string
  focus: string
}) {
  const number = query.trim().match(/^(?:№|#)\s*(\d+)$/)
  const tokens = normalized(query).trim().split(' ').filter(Boolean)
  return questions.filter((item) => {
    if (focus && focus !== item.id) return false
    if (view === 'variant2' && item.variant !== 2) return false
    if ((kind && kind !== item.kind) || (web && web !== item.web)) return false
    // Хвост лекции 3 дословно повторён в лекции 4.
    const common = source === 'l3' && !!item.parallel
    if (
      source &&
      source !== item.source &&
      !common &&
      !(source === 'lectures' && /^l\d/.test(item.source)) &&
      !(source === 'tasks' && /^p\d/.test(item.source))
    )
      return false
    if (number) return item.number === Number(number[1])
    if (!tokens.length) return true
    let text = index.get(item.id)
    if (!text) {
      text = normalized(
        [
          item.id,
          String(item.number),
          locationLabel(item),
          ...comparison(item).map(({ parts }) => parts.join('')),
          item.reason,
          item.question,
          item.related ? related[item.related as keyof typeof related].label : '',
          kinds[item.kind as keyof typeof kinds],
          item.parallel ? 'Лекция 3' : '',
        ].join(' '),
      )
      index.set(item.id, text)
    }
    return tokens.every((t) => text.includes(t))
  })
}
