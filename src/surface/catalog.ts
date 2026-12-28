import { link } from '../routes.ts'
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
export const experiments = {
  applicants: 'Сколько абитуриентов нужно для набора?',
  ratings: 'Распределение баллов десяти студентов',
  iterations: 'Сходимость методов Якоби и Гаусса — Зейделя',
  approximation: 'Приближение функции многочленами Маклорена',
  algorithm: 'Четыре метода уточнения корня',
  interval: 'Сужение отрезка поиска минимума',
  predator: 'Численность хищников и жертв во времени',
}
export type ExperimentKey = keyof typeof experiments
export type ModelKey = GraphKey | ExperimentKey
export type Topic = {
  section: number
  title: string
  models: ModelKey[]
  related?: [number, string][]
  practice?: ['lab' | 'solution', string]
  solution?: string
  // Для старых закладок доступны и прежние параметрические поверхности.
  legacy?: boolean
  // В длинном разделе ссылка может находиться прямо в подразделе с формулой.
  inline?: boolean
}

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
    name: 'Температура и колебания',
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
    name: 'Вероятность набора',
    topics: [
      {
        section: 5,
        title: 'Функция распределения и плотность',
        models: ['applicants'],
        inline: true,
        practice: ['solution', 'Задача 3. Набор абитуриентов'],
      },
      { section: 5, title: 'Функция распределения и плотность', models: ['gaussian'], inline: true },
    ],
  },
  {
    chapter: 4,
    name: 'Распределение баллов',
    topics: [
      {
        section: 4,
        title: 'Параметры генеральной и выборочной совокупностей',
        models: ['ratings'],
        related: [[6, 'Проверка нормальности по критерию χ² Пирсона']],
        practice: ['solution', 'Задача 1. Рейтинги студентов'],
      },
      {
        section: 7,
        title: 'Сравнение двух средних (большие независимые выборки)',
        models: ['statistics'],
      },
    ],
  },
  {
    chapter: 5,
    name: 'Сходимость и невязка',
    topics: [
      {
        section: 5,
        title: 'Итерационные методы',
        models: ['iterations'],
        practice: ['lab', 'Итерационные методы'],
        solution: 'Задача 4. Сравнение методов',
      },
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
    name: 'Приближение и погрешность',
    topics: [
      {
        section: 1,
        title: 'Приближение функции в окрестности точки',
        models: ['approximation', 'taylor'],
        practice: ['lab', 'Тейлор'],
        solution: '6.1. Многочлены Маклорена на двух отрезках',
      },
    ],
  },
  {
    chapter: 7,
    name: 'Уточнение корня',
    topics: [
      {
        section: 6,
        title: 'Сравнение методов',
        models: ['algorithm'],
        related: [
          [2, 'Метод дихотомии (деления отрезка пополам)'],
          [3, 'Метод Ньютона (метод касательных)'],
          [4, 'Метод хорд'],
          [5, 'Метод простой итерации'],
        ],
        practice: ['lab', 'Отделение корней'],
        solution: 'Сравнение результатов вычислений',
      },
      {
        section: 1,
        title: 'Постановка задачи',
        models: ['roots'],
        practice: ['lab', 'Отделение корней'],
        legacy: true,
      },
    ],
  },
  {
    chapter: 8,
    name: 'Поиск минимума на отрезке',
    topics: [
      {
        section: 2,
        title: 'Сужение отрезка поиска',
        models: ['interval'],
        related: [
          [3, 'Два варианта дихотомии'],
          [4, 'Золотое сечение и числа Фибоначчи'],
        ],
        practice: ['lab', 'Поиск минимума'],
        solution: '8.3–8.4. Минимум и проверка',
      },
      {
        section: 1,
        title: 'Экстремум и стационарная точка',
        models: ['minimum'],
        practice: ['lab', 'Поиск минимума'],
        legacy: true,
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
        related: [
          [2, 'Метод Хука — Дживса'],
          [3, 'Метод наискорейшего спуска'],
          [4, 'Метод Ньютона с регулировкой шага'],
        ],
        practice: ['lab', 'Траектории методов'],
        solution: '9.3–9.5. Два равных минимума',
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
        solution: '10.2. Прямые методы',
      },
    ],
  },
  {
    chapter: 11,
    name: 'Динамика популяций',
    topics: [
      {
        section: 4,
        title: 'Взаимодействие хищника и жертвы',
        models: ['predator', 'cycles'],
        practice: ['lab', 'Хищник и жертва'],
        solution: '11.5. Средние за цикл',
      },
      {
        section: 2,
        title: 'Поколения, равновесие и устойчивость',
        models: ['generations'],
        practice: ['lab', 'Параметр b'],
        solution: '11.2. Показатель b',
      },
      {
        section: 3,
        title: 'Конкуренция и совместное существование',
        models: ['first', 'second'],
        practice: ['lab', 'Конкуренция'],
        solution: '11.4. Конкуренция',
      },
    ],
  },
  {
    chapter: 12,
    name: 'Экономический выбор',
    topics: [
      { section: 1, title: 'План выпуска и дефицит ресурсов', models: ['production'] },
      { section: 2, title: 'Распределение бюджета между двумя благами', models: ['utility'] },
    ],
  },
]
export const sections = groups.map((group) => ({
  ...group,
  models: group.topics.filter((t) => !t.legacy).flatMap((t) => t.models),
}))
const keys = sections.flatMap((g) => g.topics.flatMap((t) => t.models))
export function graphTopic(key: ModelKey) {
  const group = sections.find((g) => g.topics.some((t) => t.models.includes(key)))!
  const topic = group.topics.find((t) => t.models.includes(key))!
  return { group, ...topic }
}

export function isExperiment(key: ModelKey): key is ExperimentKey {
  return Object.hasOwn(experiments, key)
}
export function graphTitle(key: ModelKey) {
  if (isExperiment(key)) return experiments[key]
  return key === 'search' ? 'Два минимума и седловая точка' : studies[key].title
}

export const shortNames: Partial<Record<ModelKey, string>> = {
  length: 'Длина',
  sum: 'Сумма',
  max: 'Максимум',
  heat: 'Нагрев',
  wave: 'Струна',
  cooling: 'Остывание',
  potential: 'Потенциал',
  applicants: 'Набор',
  gaussian: 'Плотность',
  ratings: 'Баллы',
  statistics: 'Средние',
  iterations: 'Итерации',
  residual: 'Невязка',
  approximation: 'Маклорен',
  taylor: 'Погрешность',
  predator: 'Динамика',
  cycles: 'Циклы',
  generations: 'Поколения',
  first: 'Вид 1',
  second: 'Вид 2',
  production: 'Выпуск',
  utility: 'Бюджет',
}
export const graphUrl = (key: ModelKey) => '#/graphs/' + key

// Номер раздела определяет начальный метод. Сохраняем его в ссылке и при открытии в новом окне.
const presets: Partial<Record<ModelKey, Record<number, [string, number, string]>>> = {
  algorithm: {
    2: ['bisection', 0, 'Деление отрезка пополам'],
    3: ['newton', 1, 'Касательная в методе Ньютона'],
    4: ['chord', 2, 'Построение хорды'],
    5: ['iteration', 3, 'Шаг простой итерации'],
  },
  interval: {
    3: ['bisection', 0, 'Сужение отрезка методом дихотомии'],
    4: ['golden', 2, 'Золотое сечение и метод Фибоначчи'],
  },
  search: {
    2: ['hooke', 0, 'Траектория метода Хука — Дживса'],
    3: ['descent', 1, 'Траектория наискорейшего спуска'],
    4: ['newton', 2, 'Траектория метода Ньютона'],
  },
}
export function modelEntry(key: ModelKey, section?: number) {
  const preset = section && presets[key]?.[section]
  return preset
    ? { href: graphUrl(key) + '?method=' + preset[0], title: preset[2] }
    : { href: graphUrl(key) }
}
export function initialMethod(key: ModelKey, hash: string) {
  return Object.values(presets[key] ?? {}).find(
    ([slug]) => hash === graphUrl(key) + '?method=' + slug,
  )?.[1]
}
export function chapterGraphUrl(
  key: ModelKey,
  mode: 'theory' | 'lab' | 'solution' = 'theory',
  section?: number,
) {
  const topic = graphTopic(key)
  const suffix = section && section !== topic.section ? '&section=' + section : ''
  return link(topic.group.chapter, mode) + '?graph=' + key + suffix
}
export function graphAnchor(hash: string): ModelKey | null {
  const id = hash.split('?graph=')[1]?.split('&')[0]
  const key = keys.find((k) => k === id)
  if (!key) return null
  const { practice, solution, related } = graphTopic(key)
  return hash === chapterGraphUrl(key) ||
    related?.some(([n]) => hash === chapterGraphUrl(key, 'theory', n)) ||
    (practice && hash === chapterGraphUrl(key, practice[0])) ||
    (solution && hash === chapterGraphUrl(key, 'solution'))
    ? key
    : null
}
export function graphKey(hash: string): ModelKey | null {
  if (hash === '#/graphs') return keys[0]
  const path = hash.split('?')[0]
  const key = keys.find((k) => graphUrl(k) === path)
  return key && (path === hash || initialMethod(key, hash) !== undefined) ? key : null
}
