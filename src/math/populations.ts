import type { Point } from './common.ts'
import { bisect } from './common.ts'

export function generations(a: number, b: number, R: number) {
  const values = [200]
  for (let i = 0; i < 6000; i++) {
    const n = values[i]
    values.push((R * n) / (1 + (a * n) ** b))
  }
  const tail = values.slice(-1000)
  let period = 0
  for (let k = 1; k <= 32; k++) {
    if (tail.slice(k).every((v, i) => Math.abs(v - tail[i]) <= 1e-8)) {
      period = k
      break
    }
  }
  return {
    values,
    period,
    equilibrium: (R - 1) ** (1 / b) / a,
    min: Math.min(...tail),
    max: Math.max(...tail),
  }
}

type Field = (x: number, y: number) => Point
function rk4(f: Field, x: number, y: number, h: number): Point {
  const [a, b] = f(x, y)
  const [c, d] = f(x + (h * a) / 2, y + (h * b) / 2)
  const [e, g] = f(x + (h * c) / 2, y + (h * d) / 2)
  const [i, j] = f(x + h * e, y + h * g)
  return [x + (h * (a + 2 * c + 2 * e + i)) / 6, y + (h * (b + 2 * d + 2 * g + j)) / 6]
}
export function competition(u: number, v: number, x: number, y: number) {
  const rhs: Field = (a, b) => [1.5 * a * (1 - (a + u * b) / 150), 2 * b * (1 - (b + v * a) / 200)]
  const path = [[0, x, y]]
  for (let i = 1; i <= 2500; i++) {
    ;[x, y] = rk4(rhs, x, y, 0.02)
    if (i % 5 === 0) path.push([i * 0.02, x, y])
  }
  const D = 1 - u * v
  return { path, limit: u >= 0.75 ? [0, 200] : [(150 - 200 * u) / D, (200 - 150 * v) / D] }
}

export function predator(q: number, f: number) {
  // В логарифмических координатах не теряем очень малые популяции.
  const mean = (2 * q) / f
  let x = Math.log(150 / mean),
    y = Math.log(5 / 4),
    time = 0
  const rhs: Field = (a, b) => [-2 * Math.expm1(b), q * Math.expm1(a)]
  const energy = (a: number, b: number) => q * (Math.expm1(a) - a) + 2 * (Math.expm1(b) - b)
  const level = energy(x, y),
    path = [[0, 150, 5]],
    crossings: number[] = []
  const logMin = Math.log10(mean) + bisect((z) => energy(z, 0) - level, -level / q - 2, 0) / Math.LN10
  let drift = 0
  for (let i = 1; i < 2000000; i++) {
    const h = Math.min(0.008, 0.012 / Math.max(2 * Math.exp(y), q * Math.exp(x)))
    const [nx, ny] = rk4(rhs, x, y, h)
    if (x <= 0 && nx > 0) crossings.push(time - (h * x) / (nx - x))
    time += h
    x = nx
    y = ny
    drift = Math.max(drift, Math.abs(energy(x, y) - level))
    if (i % 3 === 0) path.push([time, mean * Math.exp(x), 4 * Math.exp(y)])
    if (crossings.length === 3) {
      const period = (crossings[2] - crossings[0]) / 2
      return { mean, period, drift, logMin, path: path.filter((row) => row[0] <= 2 * period) }
    }
  }
  throw Error('Не удалось оценить период')
}
