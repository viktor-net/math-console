import { grid, range } from './common.ts'
export const original = (x: number) => 3 + x + Math.sin(3 * x)
export const functions = [
  (x: number) => x * Math.sin(x * x),
  (x: number) => (3 * x ** 5 + 1) / (2 * x + 3),
]
export const randomNodes = [
  0.35786962735087235, 0.7098346686193024, 0.7410010542160961, 0.9345368022869702, 1.279826331430309,
]
export const chebyshev = range(5).map((j) => 1 - Math.cos(((2 * j + 1) * Math.PI) / 10))

export function taylor(n: number) {
  const coefficients = [3, 4, 0, -9 / 2, 0, 81 / 40].slice(0, n + 1)
  return (x: number) => coefficients.reduceRight((s, c) => s * x + c, 0)
}
export const sineCoefficient = (k: number) => (2 * (-1) ** (k + 1)) / k + (k === 3 ? 1 : 0)
export function fourier(n: number) {
  const b = range(n).map((i) => sineCoefficient(i + 1))
  return (x: number) => b.reduce((sum, c, i) => sum + c * Math.sin((i + 1) * x), 3)
}
type Fn = (x: number) => number
export function lagrange(f: Fn, n: number) {
  const nodes = grid(0, 2, n),
    values = nodes.map(f)
  function evaluate(x: number) {
    return nodes.reduce(
      (s, u, i) => s + nodes.reduce((p, v, j) => (i === j ? p : (p * (x - v)) / (u - v)), values[i]),
      0,
    )
  }
  return { nodes, values, evaluate }
}
export function newton(f: Fn, nodes: number[]) {
  // После шага k в c[k] лежит разделённая разность порядка k.
  const c = nodes.map(f)
  for (let k = 1; k < c.length; k++) {
    for (let j = c.length - 1; j >= k; j--) c[j] = (c[j] - c[j - 1]) / (nodes[j] - nodes[j - k])
  }
  function evaluate(x: number) {
    let y = c.at(-1)!
    for (let i = c.length - 2; i >= 0; i--) y = y * (x - nodes[i]) + c[i]
    return y
  }
  return { nodes, values: c, evaluate }
}
export function errors(f: Fn, g: Fn, a: number, b: number) {
  let max = 0,
    at = a,
    total = 0
  for (const x of grid(a, b, 20000)) {
    const d = Math.abs(f(x) - g(x))
    if (d > max) {
      max = d
      at = x
    }
    total += d * d
  }
  return { max, at, rms: Math.sqrt(total / 20001) }
}
