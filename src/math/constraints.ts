import { dot, move, linearSystem, range } from './common.ts'

const S = [1, 1, 1],
  T = [2, -1, 1]
const neg = (x: number[]) => x.map((v) => -v)
const rows = [neg(S), neg(T)]
export const cost = ([x, y, z]: number[]) => x * x + 2 * y * y + 2 * z * z + 1
const grad = ([x, y, z]: number[]) => [2 * x, 4 * y, 4 * z]
const slack = (x: number[]) => [dot(S, x) - 3, dot(T, x) - 5]
const feasible = (x: number[]) => slack(x).every((v) => v >= 0)
const start = [3, 1, 1]

export const patterns = [
  [4, 2, 2, 2, 1, 1, 1, 1, 0, 0, 0, 0, 0],
  [0, 1, 0, 0, 2, 0, 1, 1, 3, 2, 1, 0, 2],
  [0, 0, 1, 0, 0, 2, 1, 0, 0, 1, 2, 1, 0],
  [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
]
export const stated = [4, 44, 29, 9, 39, 9, 24, 4, 34, 19, 4, 34, 14]
export const lengths = [45, 50, 65, 85],
  order = [90, 96, 88, 56]
export const waste = range(13).map(
  (j) =>
    184 -
    dot(
      lengths,
      patterns.map((row) => row[j]),
    ),
)

export function cutting(table: boolean) {
  // Нижние границы для ВСЕХ планов. На одном листе размещается не более 180 см.
  const need = dot(lengths, order)
  const physical = 184 * Math.ceil(need / (184 - Math.min(...waste))) - need
  const weights = [1, -4, 4, 7]
  const reduced = stated.map(
    (w, j) =>
      w -
      dot(
        weights,
        patterns.map((r) => r[j]),
      ),
  )
  if (Math.min(...reduced) < 0) throw Error('Оценка неприменима')
  const lower = table ? Math.min(physical, dot(weights, order) + reduced[12]) : physical

  // Ищем план, достигающий нижней оценки. Достаточно проверить способы 1,3,6,8,11,13.
  for (let n13 = 0; n13 <= (table ? 1 : 0); n13++) {
    const n8 = order[3],
      n11 = order[1] - n8 - 2 * n13
    for (let n6 = Math.floor((order[2] - 2 * n11) / 2); n6 >= 0; n6--) {
      const n3 = order[2] - 2 * n11 - 2 * n6,
        n1 = (order[0] - n8 - 2 * n3 - n6) / 4
      const plan = [n1, 0, n3, 0, 0, n6, 0, n8, 0, 0, n11, 0, n13]
      if (!plan.every((v) => Number.isInteger(v) && v >= 0)) continue
      const made = patterns.map((r) => dot(plan, r))
      if (made.every((v, i) => v === order[i]) && dot(plan, table ? stated : waste) === lower)
        return { plan, made, lower, sheets: plan.reduce((a, b) => a + b), actual: dot(plan, waste) }
    }
  }
  throw Error('Не удалось достичь нижней оценки')
}

function box() {
  // Те же девять случайных допустимых вершин, что в письменном расчёте (зерно 2026).
  const vertices = [
    start,
    [2.7410010542160963, 0.7098346686193024, 1.58103649170653],
    [3.810287673354348, 0.3547063836460973, 1.305569605370264],
    [2.5966055347111388, 1.933924400324781, 1.8397003210745564],
    [3.271741608289303, 1.5054641941581732, 1.0303073926447035],
    [3.6517905167511397, 0.8967610908002064, 0.6776249066275237],
    [2.5557984310003183, 0.45266611368680687, 1.0516336866904967],
    [2.895403803077442, 0.7303616022647827, 0.39079519974310806],
    [3.1897317420121056, 0.8706263119012891, 0.5999830074902996],
    [3.213419353369958, 0.6902011573345843, 1.8936395819592968],
  ]
  let stable = 0,
    previous = Infinity
  const path: number[][] = []
  for (let k = 0; k < 5000; k++) {
    vertices.sort((a, b) => cost(a) - cost(b))
    const center = range(3).map((i) => vertices.slice(0, -1).reduce((s, x) => s + x[i], 0) / 9)
    path.push(center)
    if (Math.abs(cost(center) - previous) < 1e-10) stable++
    else {
      stable = 0
      previous = cost(center)
    }
    if (stable === 5) return path
    const worst = vertices[9],
      reflection = move(center, worst, -1)
    for (let alpha = 1.3; alpha > 1e-30; alpha /= 2) {
      const trial = move(center, reflection, alpha)
      if (feasible(trial) && cost(trial) <= cost(worst)) {
        vertices[9] = trial
        break
      }
    }
  }
  throw Error('Комплекс не стабилизировался')
}

function step(x: number[], p: number[]) {
  if (Math.hypot(...p) < 1e-12) return x
  let t = Math.max(0, -dot(grad(x), p) / dot(grad(p), p))
  rows.forEach((row, i) => {
    const v = dot(row, p)
    if (v > 1e-12) t = Math.min(t, Math.max(0, slack(x)[i]) / v)
  })
  return move(x, p, t)
}

function projection() {
  let x = start
  const path = [x]
  for (let k = 0; k < 100; k++) {
    const g = grad(x),
      C = rows.filter((_, i) => slack(x)[i] <= 1e-10)
    let p = neg(g)
    while (C.length) {
      const R = C.map((r) => C.map((s) => dot(r, s)))
      const lambda = linearSystem(
        R,
        C.map((r) => -dot(r, g)),
      )!
      p = C.reduce((v, r, i) => move(v, r, -lambda[i]), neg(g))
      if (Math.hypot(...p) > 1e-10) break
      const smallest = Math.min(...lambda)
      if (smallest >= -1e-10) return path
      C.splice(lambda.indexOf(smallest), 1)
      p = neg(g)
    }
    x = step(x, p)
    path.push(x)
  }
  throw Error('Нет сходимости проекций')
}

function direction(active: number[][]) {
  // min Z при Cp ≤ Z и |pᵢ| ≤ 1. В вершине пересекаются четыре гиперплоскости.
  const A = active.map((r) => [...r, -1]),
    b = A.map(() => 0)
  for (const i of range(3))
    for (const sign of [-1, 1]) {
      A.push(range(4).map((j) => (i === j ? sign : 0)))
      b.push(1)
    }
  let best = [0, 0, 0, 0]
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < A.length; j++)
      for (let k = j + 1; k < A.length; k++)
        for (let l = k + 1; l < A.length; l++) {
          const index = [i, j, k, l]
          const v = linearSystem(
            index.map((t) => A[t]),
            index.map((t) => b[t]),
          )
          if (v && v[3] < best[3] && A.every((r, s) => dot(r, v) <= b[s] + 1e-10)) best = v
        }
  return best
}
function possible() {
  let x = start,
    eps = 0.1
  const path = [x]
  for (let k = 0; k < 1000; k++) {
    if (eps < 1e-7) return path
    const g = grad(x),
      active = rows.filter((_, i) => slack(x)[i] < eps)
    let p = neg(g)
    if (active.length) {
      const v = direction([g, ...active])
      p = v.slice(0, 3)
      if (v[3] >= -eps) eps /= 2
    }
    x = step(x, p)
    path.push(x)
  }
  throw Error('Нет сходимости возможных направлений')
}
export function direct() {
  const names = ['Бокс', 'Проекция градиента', 'Возможные направления']
  return [box(), projection(), possible()].map((path, i) => {
    const x = path.at(-1)!
    return { name: names[i], x, value: cost(x), path, slack: slack(x) }
  })
}

const insideCost = ([x, y, z]: number[]) => 3 * x * x + 2 * y * y + 2 * z * z + 10
function barrier(x: number[], mu: number) {
  const gap = (v: number[]) => [dot(S, v) - 3, 5 - dot(T, v)]
  const phi = (v: number[]) => insideCost(v) - mu * gap(v).reduce((s, a) => s + Math.log(a), 0)
  for (let k = 0; k < 100; k++) {
    const J = [neg(S), T].map((r, i) => r.map((v) => v / gap(x)[i]))
    const H = [6, 4, 4]
    const g = H.map((h, i) => h * x[i] + mu * (J[0][i] + J[1][i]))
    const M = H.map((h, i) =>
      H.map((_, j) => (i === j ? h : 0) + mu * (J[0][i] * J[0][j] + J[1][i] * J[1][j])),
    )
    const p = linearSystem(M, neg(g))!
    if (-dot(g, p) < 1e-18 || Math.hypot(...p) < 1e-13) return x
    let t = 1
    while (Math.min(...gap(move(x, p, t))) <= 0 || phi(move(x, p, t)) > phi(x) + 1e-4 * t * dot(g, p)) {
      t /= 2
      if (t < 1e-15) throw Error('Слишком малый шаг')
    }
    x = move(x, p, t)
  }
  throw Error('Нет сходимости внутреннего метода')
}
function exterior(r: number) {
  // Минимум на каждом квадратичном участке. Блочная система устойчива при больших r.
  for (const B of [[T], [S, T]]) {
    const M = [2, 4, 4].map((h, i) => [
      ...range(3).map((j) => (i === j ? h : 0)),
      ...B.map((row) => row[i]),
    ])
    B.forEach((row, i) => M.push([...row, ...B.map((_, j) => (i === j ? -1 / r : 0))]))
    const x = linearSystem(M, [0, 0, 0, ...(B.length === 1 ? [5] : [3, 5])])!.slice(0, 3)
    if (dot(S, x) < 3 === (B.length === 2)) return x
  }
  throw Error('Нет минимума на выбранных участках')
}
export function penalties(inside: boolean) {
  const log = [],
    f = inside ? insideCost : cost
  let x = [1, 1, 2]
  for (let k = 0; k < 15; k++) {
    const prev = x,
      param = 10 ** (inside ? -k : k)
    x = inside ? barrier(prev, param) : exterior(param)
    const gap = inside
      ? Math.min(dot(S, x) - 3, 5 - dot(T, x))
      : Math.max(0, 3 - dot(S, x), Math.abs(dot(T, x) - 5))
    log.push({ param, x, value: f(x), gap })
    if (Math.abs(f(x) - f(prev)) < 5e-8 && Math.hypot(...move(x, prev, -1)) < 1e-8) return log
  }
  throw Error('Не достигнута точность')
}
