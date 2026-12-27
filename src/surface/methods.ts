import { bisect } from '../math/common.ts'
import { eliminate, residual } from '../math/linear.ts'
import { original, taylor } from '../math/approx.ts'
import { F } from '../math/roots.ts'
import { quartic } from '../math/minimum.ts'
import { cost } from '../math/constraints.ts'
import { sample, type Study } from './field.ts'

const solution = eliminate().x
export const linearResidual: Study = {
  title: 'Невязка линейной системы',
  formula: 'r = ‖Ax − b‖∞',
  axes: ['x₁', 'x₂', 'r'],
  x: [solution[0] - 1, solution[0] + 1],
  y: [solution[1] - 1, solution[1] + 1],
  z: [0, 12],
  evaluate: (u, v) => residual([u, v, solution[2]]),
  control: { label: 'Отклонение x₂ от решения', min: -1, max: 1, step: 0.01, initial: 0 },
  probe: (d) => [solution[0], solution[1] + d],
  trace: (d) => sample((t) => [solution[0] + 2 * t - 1, solution[1] + d]),
  note: 'Третья координата фиксирована при x₃ = 40180/9497. Высота равна наибольшему модулю ошибки в трёх уравнениях. В точном решении все три ошибки одновременно равны нулю.',
}

// Разложение той же функции около произвольной точки a. При a = 0
// используем многочлен из расчёта, чтобы обе иллюстрации совпадали.
export function taylorStudy(degree: number, radius: number): Study {
  const atZero = taylor(degree)
  const error = (x: number, a: number) => {
    if (a === 0) return Math.abs(original(x) - atZero(x))
    const dx = x - a
    let approx = original(a) + (degree ? dx : 0),
      term = 1
    for (let n = 1; n <= degree; n++) {
      term *= (3 * dx) / n
      approx += term * Math.sin(3 * a + (n * Math.PI) / 2)
    }
    return Math.abs(original(x) - approx)
  }
  // Для |a| ≤ b/2 оценим верхнюю границу на сетке с небольшим запасом.
  let peak = 0
  for (let i = 0; i <= 100; i++)
    for (let j = 0; j <= 100; j++)
      peak = Math.max(peak, error(radius * (i / 50 - 1), radius * (j / 100 - 0.5)))
  const unit = 10 ** Math.floor(Math.log10(peak)) / 10
  const limit = unit * 4 * Math.ceil((peak * 1.01) / (4 * unit))
  return {
    title: 'Погрешность разложения Тейлора',
    formula: 'E = |F(x) − Pₙ(x, a)|,  n = ' + degree,
    axes: ['x', 'a', 'E'],
    x: [-radius, radius],
    y: [-radius / 2, radius / 2],
    z: [0, limit],
    evaluate: error,
    control: {
      label: 'Центр a в долях ' + (radius === 1 ? 'единицы' : 'π'),
      min: -0.5,
      max: 0.5,
      step: 0.01,
      initial: 0,
    },
    probe: (p) => [p > 0 ? -radius : radius, p * radius],
    trace: (p) => sample((t) => [radius * (2 * t - 1), p * radius]),
    reference: sample((t) => [radius * (t - 0.5), radius * (t - 0.5)]),
    note: 'Пунктир проходит через точки x = a, где погрешность равна нулю. Точка на сечении показывает ошибку на дальнем конце отрезка. При a = 0 получается ряд Маклорена.',
  }
}

const right = bisect((u) => F(u) + 1, Math.PI / 4, Math.PI / 2)
export const rootFamily: Study = {
  title: 'Смещение корней уравнения',
  formula: 'F = x² cos(2x) + c',
  axes: ['x', 'c', 'F'],
  x: [-2.5, 2.5],
  y: [0, 2],
  z: [-4, 4],
  evaluate: (x, c) => F(x) - 1 + c,
  control: { label: 'Свободный член c', min: 0.1, max: 2, step: 0.01, initial: 1 },
  markX: true,
  probe: (c) => [bisect((x) => F(x) - 1 + c, Math.PI / 4, Math.PI / 2), c],
  reference: sample((t) => {
    const x = Math.PI / 4 + t * (right - Math.PI / 4)
    return [x, 1 - F(x)]
  }),
  note: 'Сечение при c = 1 соответствует исходному уравнению. Точка отмечает первый положительный корень, а пунктир показывает его смещение при изменении c. Отрицательный корень симметричен ему.',
}

export const minimumFamily: Study = {
  title: 'Положение минимума',
  formula: 'f = 3x⁴ − p x + 13',
  axes: ['x', 'p', 'f'],
  x: [0, 2],
  y: [12, 60],
  z: [-64, 40],
  evaluate: (x, p) => quartic(x) + (37 - p) * x,
  control: { label: 'Коэффициент p', min: 12, max: 60, step: 1, initial: 37 },
  probe: (p) => [Math.cbrt(p / 12), p],
  reference: sample((t) => [Math.cbrt(1 + 4 * t), 12 + 48 * t]),
  note: 'Каждое сечение задаёт задачу одномерного поиска. Пунктир соединяет минимумы x* = ∛(p/12). При p = 37 выделена функция из задания 8.1.',
}
export const constrained: Study = {
  title: 'Минимум на пересечении ограничений',
  formula: 'z₀ = max(0, 3 − x − y, 5 − 2x + y)',
  axes: ['x', 'y', 'f'],
  x: [1.5, 17 / 6],
  y: [-1 / 3, 0.5],
  z: [6, 18],
  evaluate: (x, y) => cost([x, y, Math.max(0, 3 - x - y, 5 - 2 * x + y)]),
  control: { label: 'Отклонение y от 1/12', min: -0.25, max: 0.25, step: 0.01, initial: 0 },
  probe: (d) => [13 / 6 + 2 * d, 1 / 12 + d],
  trace: (d) => sample((t) => [1.5 + (4 * t) / 3, 1 / 12 + d]),
  reference: sample((t) => [1.5 + (7 * t) / 6, -0.25 + (7 * t) / 12]),
  note: 'При заданных x и y значение z₀ минимизирует f среди допустимых z. Высота равна f(x, y, z₀). На пунктире S = 3 и T = 5. В точке y = 1/12 достигается минимум 41/6.',
}
