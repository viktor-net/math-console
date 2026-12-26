import { bisect } from './common.ts'
export const F = (x: number) => x * x * Math.cos(2 * x) + 1
export const solvers = ['Деление пополам', 'Ньютон', 'Хорды', 'Простая итерация']

// Положительный корень с индексом i, считая от нуля. Отрицательный получаем по симметрии.
export function root(i: number, eps = 1e-4) {
  const left = i % 2 === 0,
    sign = left ? 1 : -1
  const c = (Math.floor(i / 2) + (left ? 0.25 : 0.75)) * Math.PI
  const [a, b] = i === 0 ? [1.16, 1.21] : left ? [c, c + 0.25] : [c - 0.25, c]
  const h = (x: number) => x - c - (sign * Math.asin(1 / x ** 2)) / 2
  const dh = (x: number) => 1 + sign / (x * Math.sqrt(x ** 4 - 1))
  const fixed = left ? a : b
  const reference = bisect(F, a, b)
  const results = solvers.map((name, k) => {
    let lo = a,
      hi = b,
      x = [(a + b) / 2, fixed, left ? b : a, (a + b) / 2][k]
    const history = [x]
    for (let j = 0; j < 100; j++) {
      const d = j ? Math.abs(x - history[j - 1]) : Infinity
      const bound = [(hi - lo) / 2, Math.abs(h(x)) / 0.88, d, (0.56 / 0.44) * d][k]
      if (h(x) === 0 || bound <= eps) return { name, history, x, error: Math.abs(x - reference) }
      if (k === 0) {
        if (h(x) > 0) hi = x
        else lo = x
        x = (lo + hi) / 2
      } else if (k === 1) x -= h(x) / dh(x)
      else if (k === 2) x -= (h(x) * (x - fixed)) / (h(x) - h(fixed))
      else x -= h(x) / 2
      history.push(x)
    }
    throw Error('Метод не сошёлся')
  })
  return { a, b, reference, results }
}
