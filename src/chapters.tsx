import type { ComponentType } from 'react'
import {
  Axis3D,
  ChartSpline,
  ChartColumn,
  ChartNoAxesCombined,
  Dices,
  Grid2X2,
  IterationCw,
  LandPlot,
  Layers3,
  LineChart,
  Network,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import L1 from './course/pages/L1Functional'
import L2 from './course/pages/L2Pde'
import L3 from './course/pages/L3Probability'
import L4 from './course/pages/L4Statistics'
import L5 from './course/pages/L5LinearAlgebra'
import L7 from './course/pages/L7Nonlinear'
import L6 from './course/pages/L6'
import L8 from './course/pages/L8'
import L9 from './course/pages/L9'
import L10 from './course/pages/L10'
import L11 from './course/pages/L11'
import L12 from './course/pages/L12'
import { Lesson, type LessonData } from './course/Lesson'
import { Linear, Approx, Roots } from './pages/Equations'
import { Minimum, Search } from './pages/Optimization'
import { Constraints } from './pages/Constraints'
import { Populations } from './pages/Populations'
import type { ModuleName } from './SourceDialog'

export type Chapter = {
  n: number
  short: string
  title: string
  icon: LucideIcon
  Read: ComponentType<{ solution: boolean }>
  lab?: { file: ModuleName; Page: ComponentType }
  note?: string
}
function lesson(data: LessonData) {
  return function Reading({ solution }: { solution: boolean }) {
    return <Lesson data={data} solution={solution} />
  }
}
export const chapters: Chapter[] = [
  { n: 1, short: 'Функциональный анализ', title: 'Функциональный анализ', icon: Layers3, Read: L1 },
  {
    n: 2,
    short: 'Уравнения матфизики',
    title: 'Уравнения математической физики',
    icon: Waves,
    Read: L2,
  },
  { n: 3, short: 'Теория вероятностей', title: 'Теория вероятностей', icon: Dices, Read: L3 },
  { n: 4, short: 'Статистика', title: 'Математическая статистика', icon: ChartColumn, Read: L4 },
  {
    n: 5,
    short: 'Линейные системы',
    title: 'Системы линейных уравнений',
    icon: Grid2X2,
    Read: L5,
    lab: { file: 'linear', Page: Linear },
    note: 'В разборе и в расчёте используются разные преобразования строк. Меняются начальное приближение и коэффициент сжатия. В расчёте по умолчанию также строже допуск. Сравнивайте невязку в исходной системе. По условию для сдачи требуется Mathcad.',
  },
  {
    n: 6,
    short: 'Аппроксимация',
    title: 'Приближение функций',
    icon: LineChart,
    Read: lesson(L6),
    lab: { file: 'approx', Page: Approx },
  },
  {
    n: 7,
    short: 'Нелинейные уравнения',
    title: 'Нелинейные уравнения',
    icon: IterationCw,
    Read: L7,
    lab: { file: 'roots', Page: Roots },
    note: 'В разборе первый положительный корень уточняют на отрезке от 1 до 1,2 для исходной функции. В расчёте выбран более узкий отрезок от 1,16 до 1,21 и равносильное уравнение для нужной ветви. Поэтому число шагов может отличаться. Подставьте результат в исходную функцию для проверки.',
  },
  {
    n: 8,
    short: 'Одномерный поиск',
    title: 'Одномерная оптимизация',
    icon: ChartSpline,
    Read: lesson(L8),
    lab: { file: 'minimum', Page: Minimum },
  },
  {
    n: 9,
    short: 'Многомерный поиск',
    title: 'Многомерная оптимизация',
    icon: Axis3D,
    Read: lesson(L9),
    lab: { file: 'search', Page: Search },
  },
  {
    n: 10,
    short: 'Условная оптимизация',
    title: 'Условная оптимизация',
    icon: LandPlot,
    Read: lesson(L10),
    lab: { file: 'constraints', Page: Constraints },
  },
  {
    n: 11,
    short: 'Модели популяций',
    title: 'Модели популяций',
    icon: Network,
    Read: lesson(L11),
    lab: { file: 'populations', Page: Populations },
  },
  {
    n: 12,
    short: 'Экономические модели',
    title: 'Модели экономических систем',
    icon: ChartNoAxesCombined,
    Read: lesson(L12),
  },
]
export const modes = {
  theory: 'Теория',
  sources: 'Материалы',
  solution: 'Решение',
  lab: 'Расчёт',
}
export type Mode = keyof typeof modes
export function available(c: Chapter): Mode[] {
  return c.n === 12
    ? ['theory', 'sources']
    : c.lab
      ? ['theory', 'sources', 'solution', 'lab']
      : ['theory', 'sources', 'solution']
}
export function link(n: number, mode: Mode = 'theory') {
  return '#/l' + n + (mode === 'theory' ? '' : '/' + mode)
}
export function parse(hash: string) {
  const [, num, mode] = /^#\/l(\d+)(?:\/(\w+))?$/.exec(hash) ?? []
  const old = /^#(\d+)$/.exec(hash)?.[1]
  const chapter = chapters.find((c) => c.n === Number(num ?? old))
  const view = (old ? 'lab' : mode === 'pdf' ? 'solution' : mode) as Mode
  const current: Mode = chapter && available(chapter).includes(view) ? view : 'theory'
  return { chapter, mode: current, showSheets: current === 'solution' && mode === 'pdf' }
}
