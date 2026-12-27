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
export const sections: { name: string; models: GraphKey[] }[] = [
  { name: 'Нормы векторов', models: ['length', 'sum', 'max'] },
  { name: 'Математическая физика', models: ['heat', 'wave', 'cooling', 'potential'] },
  { name: 'Плотность вероятности', models: ['gaussian'] },
  { name: 'Сравнение средних', models: ['statistics'] },
  { name: 'Невязка системы', models: ['residual'] },
  { name: 'Погрешность Тейлора', models: ['taylor'] },
  { name: 'Корни уравнения', models: ['roots'] },
  { name: 'Одномерный минимум', models: ['minimum'] },
  { name: 'Два минимума и седло', models: ['search'] },
  { name: 'Минимум с ограничениями', models: ['constraints'] },
  { name: 'Динамика популяций', models: ['generations', 'first', 'second', 'cycles'] },
  { name: 'Экономические модели', models: ['production', 'utility'] },
]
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

// Ссылка из каталога открывает тот же пример в тексте или на вкладке расчёта.
export function graphAnchor(hash: string) {
  const key = hash.split('?graph=')[1]
  return key && Object.hasOwn(studies, key) ? (key as StudyKey) : null
}

export function graphKey(hash: string): GraphKey | null {
  if (hash === '#/graphs') return 'search'
  return sections.flatMap((s) => s.models).find((key) => graphUrl(key) === hash) ?? null
}
