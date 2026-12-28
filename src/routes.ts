import { mapSections } from './course/mapSections.ts'
import { chapterForTopic, reviewChapters, reviewModes, type ReviewKey } from './course/reviews.ts'
import type { modes } from './dialogTabs.ts'

export type Mode = keyof typeof modes

// Номера лекций нужны для заданий и печати. Адрес главы от её номера не зависит.
const lectures = [
  'functional-analysis',
  'mathematical-physics',
  'probability',
  'statistics',
  'linear-systems',
  'approximation',
  'nonlinear-equations',
  'one-dimensional-optimization',
  'multidimensional-optimization',
  'constrained-optimization',
  'population-models',
  'economic-models',
]

const tabNames: Record<Mode, string> = {
  theory: 'theory',
  sources: 'materials',
  solution: 'solution',
  lab: 'lab',
  code: 'code',
  notation: 'notation',
}
const modesByName = new Map(Object.entries(tabNames).map(([mode, name]) => [name, mode as Mode]))

// Первый расчёт открывается по адресу самой вкладки.
export const labTabs = {
  5: { gauss: 'Метод Гаусса', iterations: 'Итерационные методы', spectrum: 'Спектр матрицы' },
  6: { taylor: 'Тейлор', fourier: 'Фурье', lagrange: 'Лагранж', newton: 'Ньютон' },
  8: { minimum: 'Поиск минимума', algorithms: 'Схемы алгоритмов', tangent: 'Касательная к эллипсу' },
  9: { paths: 'Траектории методов', geometry: 'Цилиндр и конус' },
  10: {
    cutting: 'Раскрой',
    'direct-methods': 'Прямые методы',
    barrier: 'Внутренний штраф',
    penalty: 'Внешний штраф',
  },
  11: {
    'parameter-a': 'Параметр a',
    'parameter-b': 'Параметр b',
    'parameter-r': 'Параметр R',
    competition: 'Конкуренция',
    'predator-prey': 'Хищник и жертва',
  },
}

export function labDetail(n: number, title?: string) {
  const tabs = labTabs[n as keyof typeof labTabs]
  return tabs && Object.entries(tabs).find(([, label], i) => i > 0 && label === title)?.[0]
}

export function materialTabs(chapter: number | ReviewKey) {
  if (typeof chapter === 'string') return ['', 'questions']
  return chapter === 1 ? ['', 'assignment', 'problems'] : chapter === 12 ? [''] : ['', 'assignment']
}

export function link(chapter: number | ReviewKey, mode: Mode = 'theory') {
  const key = typeof chapter === 'number' ? lectures[chapter - 1] : chapter
  return '#/' + key + '/' + tabNames[mode]
}

export function topicLink(id: string) {
  return link(chapterForTopic(id)!.key) + '/section/' + id
}

export function chapterRoute(page: string) {
  const match = /^#\/([a-z-]+)\/([a-z]+)(?:\/(.+))?$/.exec(page)
  if (!match) return
  const [, key, tab, detail = ''] = match
  const mode = modesByName.get(tab)
  if (!mode) return
  const n = lectures.indexOf(key) + 1
  const review = reviewChapters.find((c) => c.key === key)
  if (!n && !review) return
  if (review && !reviewModes.some((m) => m === mode)) return
  if (detail && mode === 'lab') {
    const tabs = labTabs[n as keyof typeof labTabs]
    if (!tabs || !Object.keys(tabs).slice(1).includes(detail)) return
  } else if (detail && mode === 'sources') {
    if (!materialTabs(review?.key ?? n).includes(detail)) return
  } else if (detail && (mode !== 'code' || !/^(?:example|(?:module|common)(?:\/\w+)?)$/.test(detail)))
    return
  return { n, review, mode, detail }
}

function isChapter(key: string) {
  return lectures.includes(key) || reviewChapters.some((c) => c.key === key)
}

export function canonicalHash(hash: string) {
  // Если в ссылке осталась только глава, открываем её с начала теории.
  const chapterKey = /^#\/([a-z-]+)\/?$/.exec(hash)?.[1]
  if (chapterKey && isChapter(chapterKey)) return '#/' + chapterKey + '/theory'

  // В промежуточной схеме вкладка стояла перед названием главы.
  const reversed = /^#\/([a-z]+)\/([a-z-]+)(?=[/?]|$)/.exec(hash)
  if (reversed && modesByName.has(reversed[1]) && isChapter(reversed[2])) {
    const [, tab, key] = reversed
    return '#/' + key + '/' + tab + hash.slice(reversed[0].length)
  }
  // Прежние закладки и ссылки из опубликованных конспектов.
  const old = /^#(\d+)$/.exec(hash)
  const lecture = /^#\/l(\d+)(?:\/(\w+))?(\?graph=.+)?$/.exec(hash)
  const n = Number(lecture?.[1] ?? old?.[1])
  if (lectures[n - 1]) {
    const tab = old ? 'lab' : lecture?.[2]
    if (tab === 'pdf' && n !== 12) return link(n, 'solution') + '/sheets'
    const mode = tab === 'sources' ? 'sources' : (modesByName.get(tab ?? '') ?? 'theory')
    return link(n, mode) + (lecture?.[3] ?? '')
  }
  const exam = /^#\/exam(?:\/([a-z-]+)(?:\/([a-z]+))?)?$/.exec(hash)
  if (!exam) return hash || '#/map'
  const id = exam[1]
  const key = !id || id === 'basics' ? 'processes' : id === 'methods' ? 'systems' : id
  const chapter = reviewChapters.find((c) => c.key === key)
  if (!chapter) return !exam[2] && chapterForTopic(id) ? topicLink(id) : hash
  if (exam[2] === 'pdf') return link(chapter.key, 'solution') + '/sheets'
  const mode = reviewModes.find((m) => m === (exam[2] ?? 'theory'))
  return mode ? link(chapter.key, mode) : hash
}

// При переходе между отметками одной страницы сохраняем её содержимое и ввод.
export function pageOf(hash: string) {
  if (Object.values(mapSections).some(({ id }) => hash === '#/map/' + id)) return '#/map'
  return hash.replace(/\/(?:section\/[a-z0-9-]+|task\/\d+|sheets(?:\/\d+)?)$/, '')
}
