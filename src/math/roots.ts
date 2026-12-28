import { bisect, type Point } from './common.ts'
export const F = (x: number) => x * x * Math.cos(2 * x) + 1
export const solvers = ['Деление пополам', 'Ньютон', 'Хорды', 'Простая итерация']

// Для построений и для итераций используем одну и ту же ветвь уравнения.
export function branch(i: number) {
  const left = i % 2 === 0,
    sign = left ? 1 : -1
  const c = (Math.floor(i / 2) + (left ? 0.25 : 0.75)) * Math.PI
  const [a, b] = i === 0 ? [1.16, 1.21] : left ? [c, c + 0.25] : [c - 0.25, c]
  const h = (x: number) => x - c - (sign * Math.asin(1 / x ** 2)) / 2
  const dh = (x: number) => 1 + sign / (x * Math.sqrt(x ** 4 - 1))
  const fixed = left ? a : b
  const phi = (x: number) => x - h(x) / 2
  return { a, b, h, dh, phi, c, left, fixed }
}

// Положительный корень с индексом i, считая от нуля. Отрицательный получаем по симметрии.
export function root(i: number, eps = 1e-4) {
  const { a, b, h, dh, phi, left, fixed } = branch(i)
  const reference = bisect(F, a, b)
  const intervals: Point[] = []
  const results = solvers.map((name, k) => {
    let lo = a,
      hi = b,
      x = [(a + b) / 2, fixed, left ? b : a, (a + b) / 2][k]
    const history = [x]
    const estimates: (number | null)[] = []
    for (let j = 0; j < 100; j++) {
      const d = j ? Math.abs(x - history[j - 1]) : Infinity
      const bound = [(hi - lo) / 2, Math.abs(h(x)) / 0.88, d, (0.56 / 0.44) * d][k]
      if (k === 0) intervals.push([lo, hi])
      // Начальная точка ещё не даёт оценки по длине последнего шага.
      estimates.push(Number.isFinite(bound) ? bound : null)
      if (h(x) === 0 || bound <= eps)
        return { name, history, estimates, x, error: Math.abs(x - reference) }
      if (k === 0) {
        if (h(x) > 0) hi = x
        else lo = x
        x = (lo + hi) / 2
      } else if (k === 1) x -= h(x) / dh(x)
      else if (k === 2) x -= (h(x) * (x - fixed)) / (h(x) - h(fixed))
      else x = phi(x)
      history.push(x)
    }
    throw Error('Метод не сошёлся')
  })
  return { a, b, reference, results, intervals }
}
