// Номер раздела относится к программе экзамена. Номера лекций остаются за преподавателем.
export const reviewChapters = [
  {
    key: 'processes',
    title: 'Случайные процессы и оценки',
    section: 1,
    topics: ['correlation', 'estimation'],
  },
  {
    key: 'systems',
    title: 'Системы и оптимизация',
    section: 2,
    topics: ['cholesky', 'newton', 'optimization'],
  },
  {
    key: 'analysis',
    title: 'Численный анализ',
    section: 2,
    topics: ['splines', 'quadrature', 'differentiation'],
  },
  {
    key: 'ode-schemes',
    title: 'ОДУ и разностные схемы',
    section: 2,
    topics: ['ode', 'schemes'],
  },
  {
    key: 'models',
    title: 'Построение моделей',
    section: 3,
    topics: ['conservation', 'hierarchy', 'inverse', 'similarity'],
  },
  {
    key: 'nonlinear-dynamics',
    title: 'Нелинейная динамика',
    section: 3,
    topics: ['dynamics', 'blowup'],
  },
  {
    key: 'programs',
    title: 'Комплексы программ',
    section: 4,
    topics: ['architecture', 'components', 'libraries', 'parallel', 'sparse'],
  },
  {
    key: 'experiment',
    title: 'Вычислительный эксперимент',
    section: 4,
    topics: ['verification', 'errors'],
  },
] as const

export type ReviewChapter = (typeof reviewChapters)[number]
export type ReviewKey = ReviewChapter['key']
export type ReviewTopic = ReviewChapter['topics'][number]
export const reviewModes = ['theory', 'sources', 'solution', 'notation'] as const
export type ReviewMode = (typeof reviewModes)[number]

export const reviewGroups = [
  { label: 'Самостоятельные разборы', chapters: reviewChapters.filter((c) => c.section !== 4) },
  { label: 'Специальная часть', chapters: reviewChapters.filter((c) => c.section === 4) },
]

export function chapterForTopic(id: string) {
  return reviewChapters.find((c) => c.topics.some((topic) => topic === id))
}

export function reviewLink(key: ReviewKey, mode: ReviewMode | 'pdf' = 'theory') {
  return '#/exam/' + key + (mode === 'theory' ? '' : '/' + mode)
}

type ReviewRoute = {
  chapter: ReviewChapter
  anchor?: string
  mode?: ReviewMode
  showSheets?: boolean
}

export function reviewRoute(hash: string): ReviewRoute | undefined {
  const match = /^#\/exam(?:\/([a-z-]+)(?:\/([a-z]+))?)?$/.exec(hash)
  if (!match) return
  // Сохраняем адреса прежних вкладок и прямые ссылки с карты на вопросы программы.
  const key = match[1]
  const chapterKey = !key || key === 'basics' ? 'processes' : key === 'methods' ? 'systems' : key
  const chapter = reviewChapters.find((c) => c.key === chapterKey)
  if (match[2]) {
    if (!chapter) return
    if (match[2] === 'pdf') return { chapter, mode: 'solution', showSheets: true }
    const mode = reviewModes.find((m) => m === match[2])
    return mode && { chapter, mode }
  }
  if (chapter) return { chapter, anchor: undefined }
  const owner = chapterForTopic(key)
  if (owner) return { chapter: owner, anchor: key }
}
