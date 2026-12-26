export type Point = [number, number]
export const range = (n: number) => Array.from({ length: n }, (_, i) => i)
export const dot = (x: number[], y: number[]) => x.reduce((s, v, j) => s + v * y[j], 0)
export const move = (x: number[], p: number[], t: number) => x.map((v, j) => v + t * p[j])
export const grid = (a: number, b: number, n: number) => range(n + 1).map((i) => a + ((b - a) * i) / n)

export function linearSystem(a: number[][], b: number[]) {
  // Исключение Гаусса с выбором ведущей строки.
  const m = a.map((row, i) => [...row, b[i]])
  const n = m.length
  for (let k = 0; k < n; k++) {
    let pivot = k
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[pivot][k])) pivot = i
    if (Math.abs(m[pivot][k]) < 1e-13) return null
    ;[m[k], m[pivot]] = [m[pivot], m[k]]
    for (let i = k + 1; i < n; i++) m[i] = move(m[i], m[k], -m[i][k] / m[k][k])
  }
  const x = Array<number>(n).fill(0)
  for (let i = n - 1; i >= 0; i--) x[i] = (m[i][n] - dot(x, m[i])) / m[i][i]
  return x
}

export function bisect(f: (x: number) => number, a: number, b: number) {
  if (f(a) === 0) return a
  if (f(b) === 0) return b
  if (f(a) * f(b) > 0) throw Error('Нет перемены знака')
  for (let i = 0; i < 70; i++) {
    const m = (a + b) / 2
    if (f(m) === 0) return m
    if (f(a) * f(m) < 0) b = m
    else a = m
  }
  return (a + b) / 2
}
