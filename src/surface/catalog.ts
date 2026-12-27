import {
  norms,
  gaussian,
  zTest,
  production,
  utility,
  wave,
  heat,
  cooling,
  potential,
} from './lectures.ts'
import { linearResidual, taylorStudy, minimumFamily, rootFamily, constrained } from './methods.ts'
import { growth, nextGeneration, invariant } from './models.ts'
import type { Study } from './field.ts'

export const studies = {
  length: norms[0],
  sum: norms[1],
  max: norms[2],
  heat,
  wave,
  cooling,
  potential,
  gaussian,
  statistics: zTest,
  residual: linearResidual,
  taylor: taylorStudy(5, 1),
  roots: rootFamily,
  minimum: minimumFamily,
  constraints: constrained,
  generations: nextGeneration,
  first: growth(0.5, 0.3, false),
  second: growth(0.5, 0.3, true),
  cycles: invariant(1.5),
  production,
  utility,
} satisfies Record<string, Study>

export type StudyKey = keyof typeof studies
export type GraphKey = StudyKey | 'search'
type Topic = {
  section: number
  title: string
  models: GraphKey[]
  practice?: ['lab' | 'solution', string]
}

// Модели одной темы делят рисунок в конспекте. В каталоге можно сравнить
// все модели главы, даже если в тексте они разобраны в разных разделах.
const groups: { chapter: number; name: string; topics: Topic[] }[] = [
  {
    chapter: 1,
    name: 'Нормы векторов',
    topics: [
      { section: 8, title: 'Нормированные и банаховы пространства', models: ['length', 'sum', 'max'] },
    ],
  },
  {
    chapter: 2,
    name: 'Математическая физика',
    topics: [
      {
        section: 4,
        title: 'Начальные и граничные условия',
        models: ['heat'],
        practice: ['solution', 'Практическое задание 2'],
      },
      {
        section: 3,
        title: 'Три классических уравнения математической физики',
        models: ['wave', 'cooling', 'potential'],
      },
    ],
  },
  {
    chapter: 3,
    name: 'Плотность вероятности',
    topics: [{ section: 5, title: 'Функция распределения и плотность', models: ['gaussian'] }],
  },
  {
    chapter: 4,
    name: 'Сравнение средних',
    topics: [
      {
        section: 7,
        title: 'Сравнение двух средних (большие независимые выборки)',
        models: ['statistics'],
      },
    ],
  },
  {
    chapter: 5,
    name: 'Невязка системы',
    topics: [
      {
        section: 4,
        title: 'Нормы векторов и матриц, обусловленность',
        models: ['residual'],
        practice: ['lab', 'Метод Гаусса'],
      },
    ],
  },
  {
    chapter: 6,
    name: 'Погрешность Тейлора',
    topics: [
      {
        section: 1,
        title: 'Приближение функции в окрестности точки',
        models: ['taylor'],
        practice: ['lab', 'Тейлор'],
      },
    ],
  },
  {
    chapter: 7,
    name: 'Корни уравнения',
    topics: [
      {
        section: 1,
        title: 'Постановка задачи',
        models: ['roots'],
        practice: ['lab', 'Отделение корней'],
      },
    ],
  },
  {
    chapter: 8,
    name: 'Одномерный минимум',
    topics: [
      {
        section: 1,
        title: 'Экстремум и стационарная точка',
        models: ['minimum'],
        practice: ['lab', 'Поиск минимума'],
      },
    ],
  },
  {
    chapter: 9,
    name: 'Два минимума и седло',
    topics: [
      {
        section: 1,
        title: 'Линии уровня, градиент и гессиан',
        models: ['search'],
        practice: ['lab', 'Траектории методов'],
      },
    ],
  },
  {
    chapter: 10,
    name: 'Минимум с ограничениями',
    topics: [
      {
        section: 2,
        title: 'Активные ограничения и оптимальность',
        models: ['constraints'],
        practice: ['lab', 'Прямые методы'],
      },
    ],
  },
  {
    chapter: 11,
    name: 'Динамика популяций',
    topics: [
      {
        section: 2,
        title: 'Поколения, равновесие и устойчивость',
        models: ['generations'],
        practice: ['lab', 'Параметр b'],
      },
      {
        section: 3,
        title: 'Конкуренция и совместное существование',
        models: ['first', 'second'],
        practice: ['lab', 'Конкуренция'],
      },
      {
        section: 4,
        title: 'Взаимодействие хищника и жертвы',
        models: ['cycles'],
        practice: ['lab', 'Хищник и жертва'],
      },
    ],
  },
  {
    chapter: 12,
    name: 'Экономические модели',
    topics: [
      { section: 1, title: 'План выпуска и дефицит ресурсов', models: ['production'] },
      { section: 2, title: 'Распределение бюджета между двумя благами', models: ['utility'] },
    ],
  },
]

export const sections = groups.map((group) => ({
  ...group,
  models: group.topics.flatMap((topic) => topic.models),
}))
const keys = sections.flatMap((group) => group.models)

export function graphTopic(key: GraphKey) {
  const group = sections.find((s) => s.models.includes(key))!
  const topic = group.topics.find((t) => t.models.includes(key))!
  return { group, ...topic }
}

export function graphTitle(key: GraphKey) {
  return key === 'search' ? 'Два минимума и седловая точка' : studies[key].title
}

export const shortNames: Partial<Record<StudyKey, string>> = {
  length: 'Длина',
  sum: 'Сумма',
  max: 'Максимум',
  heat: 'Нагрев',
  wave: 'Струна',
  cooling: 'Остывание',
  potential: 'Потенциал',
  generations: 'Поколения',
  first: 'Вид 1',
  second: 'Вид 2',
  cycles: 'Циклы',
  production: 'Выпуск',
  utility: 'Бюджет',
}
export const graphUrl = (key: GraphKey) => '#/graphs/' + key

export function chapterGraphUrl(key: GraphKey, mode: 'theory' | 'lab' | 'solution' = 'theory') {
  const { group } = graphTopic(key)
  return '#/l' + group.chapter + (mode === 'theory' ? '' : '/' + mode) + '?graph=' + key
}

export function graphAnchor(hash: string) {
  const id = hash.split('?graph=')[1]
  if (!id) return null
  const key = keys.find((key) => key === id)
  if (!key) return null
  const { practice } = graphTopic(key)
  return hash === chapterGraphUrl(key) || (practice && hash === chapterGraphUrl(key, practice[0]))
    ? key
    : null
}

export function graphKey(hash: string): GraphKey | null {
  if (hash === '#/graphs') return 'search'
  return keys.find((key) => graphUrl(key) === hash) ?? null
}
