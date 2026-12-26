import { bisect, dot, move, range } from './common.ts'
export const system = [
  [31, 28, 19, 2],
  [19, 31, 21, 21],
  [75, 38, 48, 56],
]
export const A = system.map((r) => r.slice(0, 3).map((v) => v / 10))
const b = system.map((r) => r[3] / 10)
const norm = (x: number[]) => Math.max(...x.map(Math.abs))
export const residual = (x: number[]) => norm(A.map((r, i) => dot(r, x) - b[i]))

export function eliminate() {
  // Сохраняем целые числа до обратного хода.
  const m = system.map((r) => r.slice()),
    stages = [system]
  for (let k = 0; k < 2; k++) {
    for (let i = k + 1; i < 3; i++) m[i] = m[i].map((v, j) => v * m[k][k] - m[i][k] * m[k][j])
    stages.push(m.slice())
  }
  const x = [0, 0, 0]
  for (let i = 2; i >= 0; i--) x[i] = (m[i][3] - dot(x, m[i])) / m[i][i]
  return { stages, x }
}

// Невырожденное преобразование строк обеспечивает диагональное преобладание.
const P = [
  [1, -1, 0],
  [2, 1, -1],
  [-7, 4, 2],
]
export const C = P.map((r) =>
  range(4).map((j) =>
    dot(
      r,
      system.map((row) => row[j]),
    ),
  ),
)
export function iterate(seidel: boolean, eps = 1e-8) {
  let x = C.map((r, i) => r[3] / r[i])
  const q = 5 / 12
  const log = [{ x, bound: Infinity, res: residual(x) }]
  for (let k = 0; k < 100; k++) {
    const prev = x
    x = prev.slice()
    for (let i = 0; i < 3; i++) {
      let sum = C[i][3]
      for (let j = 0; j < 3; j++) if (j !== i) sum -= C[i][j] * (seidel ? x : prev)[j]
      x[i] = sum / C[i][i]
    }
    const bound = (q / (1 - q)) * norm(move(x, prev, -1))
    log.push({ x, bound, res: residual(x) })
    if (bound <= eps) return log
  }
  throw Error('Превышен лимит итераций')
}

type Complex = [number, number]
const sub = ([a, b]: Complex, [c, d]: Complex): Complex => [a - c, b - d]
const mul = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c]
function div(z: Complex, [a, b]: Complex): Complex {
  const [x, y] = mul(z, [a, -b])
  return [x / (a * a + b * b), y / (a * a + b * b)]
}
export function spectrum() {
  // Из det(λI − A) находим вещественный корень, затем делим на (λ − r).
  const r = bisect((x) => x ** 3 - 11 * x * x + 11.82 * x - 9.497, 9, 10)
  const u = (11 - r) / 2,
    v = Math.sqrt(9.497 / r - u * u)
  const roots: Complex[] = [
    [r, 0],
    [u, v],
    [u, -v],
  ]
  return roots.map((lambda) => {
    const [a, b] = A.map((row, i) =>
      row.map((value, j): Complex => (i === j ? sub([value, 0], lambda) : [value, 0])),
    )
    // Векторное произведение первых двух строк матрицы A − λI.
    const w = range(3).map((i) => {
      const j = (i + 1) % 3,
        k = (i + 2) % 3
      return sub(mul(a[j], b[k]), mul(a[k], b[j]))
    })
    const vector = w.map((z) => div(z, w[2]))
    const errors = A.map((row, i) => {
      let diff = mul(lambda, vector[i])
      row.forEach((value, j) => {
        diff = sub(diff, mul([value, 0], vector[j]))
      })
      return Math.hypot(...diff)
    })
    return { lambda, vector, error: Math.max(...errors) }
  })
}
