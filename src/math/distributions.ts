import { range } from './common.ts'

// Вероятность слева от z. В обоих примерах |z| < 2, интегрируем от 0 по формуле Симпсона.
function normalCdf(z: number) {
  const h = z / 64
  const density = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)
  let sum = density(0) + density(z)
  for (let i = 1; i < 64; i++) sum += (i % 2 ? 4 : 2) * density(i * h)
  return 0.5 + (sum * h) / 3
}

export function applicants(n: number) {
  const p = 0.8
  const probabilities = Array<number>(n + 1)
  // От P(X = n) к P(X = 0) без вычисления факториалов.
  probabilities[n] = p ** n
  for (let k = n; k > 0; k--) {
    probabilities[k - 1] = probabilities[k] * (k / (n - k + 1)) * ((1 - p) / p)
  }
  const exact = probabilities.slice(75).reduce((s, value) => s + value, 0)
  const approximate = normalCdf((n * p - 75) / Math.sqrt(n * p * (1 - p)))
  return { n, probabilities, exact, approximate }
}

export const ratings = [62, 63, 64, 65, 70, 72, 80, 84, 95, 97]
const n = ratings.length
const mean = ratings.reduce((sum, x) => sum + x, 0) / n
const sigma = Math.sqrt(ratings.reduce((sum, x) => sum + (x - mean) ** 2, 0) / n)

export function ratingIntervals(width: 5 | 10 | 20) {
  return range(40 / width).map((i) => {
    const a = 60 + i * width
    const b = a + width
    const count = ratings.filter((x) => a <= x && x < b).length
    // В расчёте для критерия Пирсона крайние группы включают оба хвоста распределения.
    const lower = a === 60 ? 0 : normalCdf((a - mean) / sigma)
    const upper = b === 100 ? 1 : normalCdf((b - mean) / sigma)
    return { a, b, count, density: count / width, expected: n * (upper - lower) }
  })
}
