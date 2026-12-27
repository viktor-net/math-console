import type { Point } from '../math/common.ts'
import { sample, type Study } from './field.ts'

const { sin, cos, exp, hypot, PI } = Math

function norm(
  title: string,
  formula: string,
  shape: string,
  limit: number,
  evaluate: Study['evaluate'],
): Study {
  return {
    title,
    formula,
    axes: ['x', 'y', 'ρ'],
    x: [-1.5, 1.5],
    y: [-1.5, 1.5],
    z: [0, limit],
    evaluate,
    control: { label: 'Радиус ρ', min: 0.1, max: 1.5, step: 0.05, initial: 1 },
    probe: (r) => [r, 0],
    trace: (r) =>
      sample((t) => {
        const a = 2 * PI * t
        const k = r / evaluate(cos(a), sin(a))
        return [k * cos(a), k * sin(a)]
      }),
    note:
      'Линия уровня соединяет векторы одинаковой длины. При взгляде сверху она образует ' +
      shape +
      '. При радиусе 1 это граница единичного шара.',
  }
}
export const norms = [
  norm('Евклидова норма', 'ρ = √(x² + y²)', 'окружность', 2.2, (x, y) => hypot(x, y)),
  norm('Сумма модулей', 'ρ = |x| + |y|', 'ромб', 3, (x, y) => Math.abs(x) + Math.abs(y)),
  norm('Максимум модулей', 'ρ = max(|x|, |y|)', 'квадрат со сторонами вдоль осей', 1.5, (x, y) =>
    Math.max(Math.abs(x), Math.abs(y)),
  ),
]

export const temperature = (x: number, t: number) => t * t + ((2 * exp(t) + exp(-2 * t)) * sin(x)) / 3
export const heat: Study = {
  title: 'Температура стержня',
  formula: 'y = t² + (2eᵗ + e⁻²ᵗ) sin(x) / 3',
  axes: ['x', 't', 'y'],
  x: [0, PI],
  y: [0, 1],
  z: [0, 3],
  evaluate: temperature,
  control: { label: 'Время t', min: 0, max: 1, step: 0.01, initial: 0.5 },
  probe: (t) => [PI / 2, t],
  note: 'Сечение показывает профиль температуры в выбранный момент. На концах стержня температура равна t². В середине стержня она максимальна.',
}
export const wave: Study = {
  title: 'Колебания струны',
  formula: 'u = sin(x) cos(t)',
  axes: ['x', 't', 'u'],
  x: [0, PI],
  y: [0, 2 * PI],
  z: [-1, 1],
  evaluate: (x, t) => sin(x) * cos(t),
  control: { label: 'Время t в долях π', min: 0, max: 2, step: 0.01, initial: 0.25 },
  probe: (p) => [PI / 2, PI * p],
  trace: (p) => sample((t) => [PI * t, PI * p]),
  note: 'Это решение волнового уравнения uₜₜ = uₓₓ. Оба конца закреплены. За время 2π середина струны проходит полный цикл колебаний.',
}
export const cooling: Study = {
  title: 'Остывание стержня',
  formula: 'u = e⁻ᵗ sin(x)',
  axes: ['x', 't', 'u'],
  x: [0, PI],
  y: [0, 4],
  z: [0, 1],
  evaluate: (x, t) => exp(-t) * sin(x),
  control: { label: 'Время t', min: 0, max: 4, step: 0.02, initial: 1 },
  probe: (t) => [PI / 2, t],
  note: 'В уравнении uₜ = uₓₓ нет источника тепла. Концы поддерживаются при нулевой температуре. За единицу времени максимум уменьшается в e раз.',
}
export const potential: Study = {
  title: 'Гармоническая функция',
  formula: 'u = x² − y²',
  axes: ['x', 'y', 'u'],
  x: [-2, 2],
  y: [-2, 2],
  z: [-4, 4],
  evaluate: (x, y) => x * x - y * y,
  control: { label: 'Координата y', min: -2, max: 2, step: 0.05, initial: 0 },
  probe: (y) => [0, y],
  reference: sample((t) => [0, 4 * t - 2]),
  note: 'Здесь uₓₓ = 2 и uᵧᵧ = −2, поэтому выполнено уравнение Лапласа. В начале координат по оси x получается минимум, а по оси y — максимум.',
}

export const gaussian: Study = {
  title: 'Плотность нормального распределения',
  formula: 'f(x, σ) = exp(−x² / (2σ²)) / (σ√(2π))',
  axes: ['x', 'σ', 'f'],
  x: [-4, 4],
  y: [0.5, 2],
  z: [0, 0.8],
  evaluate: (x, s) => exp(-0.5 * (x / s) ** 2) / (s * Math.sqrt(2 * PI)),
  control: { label: 'Стандартное отклонение σ', min: 0.5, max: 2, step: 0.01, initial: 1 },
  probe: (s) => [0, s],
  note: 'Среднее равно нулю. При увеличении σ кривая плотности становится шире и ниже. Площадь под ней на всей числовой прямой остаётся равной единице.',
}
export const zTest: Study = {
  title: 'Сравнение двух средних',
  formula: 'Z = 10Δ / (s√2)',
  axes: ['Δ', 's', 'Z'],
  x: [-6, 6],
  y: [5, 20],
  z: [-9, 9],
  evaluate: (delta, s) => (10 * delta) / (s * Math.SQRT2),
  control: { label: 'Стандартное отклонение s', min: 5, max: 20, step: 0.1, initial: 10 },
  probe: (s) => [3, s],
  reference: sample((t) => [3, 5 + 15 * t]),
  note: 'В каждой группе по 100 наблюдений. По оси Δ отложена разность средних, s одинаково для двух групп. В точке Δ = 3 сравните |Z| с двусторонней границей 1,96 при уровне значимости 0,05.',
}

const plan: Point[] = [
  [0, 0],
  [4, 0],
  [2, 4],
  [0, 5],
  [0, 0],
]
export const production: Study = {
  title: 'Допустимый план выпуска',
  formula: 'D = 3x + 2y',
  axes: ['x', 'y', 'D'],
  x: [0, 4],
  y: [0, 5],
  z: [0, 22],
  evaluate: (x, y) => 3 * x + 2 * y,
  control: { label: 'Объём выпуска x', min: 0, max: 4, step: 0.05, initial: 2 },
  probe: (x) => [x, Math.min(8 - 2 * x, 5 - x / 2)],
  trace: () => plan,
  note: 'Линия ограничивает допустимые планы на плоскости дохода. Точка показывает наибольший допустимый выпуск y для выбранного x. Наибольший доход 14 достигается в вершине (2, 4).',
}
export const utility: Study = {
  title: 'Полезность при заданном бюджете',
  formula: 'U = ∛(xy²),  2x + 4y = 120',
  axes: ['x', 'y', 'U'],
  x: [0, 60],
  y: [0, 30],
  z: [0, 40],
  evaluate: (x, y) => Math.cbrt(x * y * y),
  control: { label: 'Количество первого блага x', min: 0, max: 60, step: 0.5, initial: 20 },
  probe: (x) => [x, 30 - x / 2],
  trace: () => sample((t) => [60 * t, 30 * (1 - t)]),
  note: 'Вдоль выделенной кривой расходуется весь бюджет. При x = 20 и y = 20 полезность максимальна среди доступных наборов. Более высокие точки лежат за пределами бюджета.',
}
