import { bisect, linearSystem, move } from './common.ts'
export const objective = ([x, y]: number[]) => x ** 4 + y * y - 3 * x * y
export const grad = ([x, y]: number[]) => [4 * x ** 3 - 3 * y, 2 * y - 3 * x]
const start = [-1, 3]

function hooke() {
  let base = start,
    step = 0.5
  const path = [base]
  while (step >= 1e-8) {
    let y = base
    for (const e of [
      [1, 0],
      [0, 1],
    ]) {
      const trials = [y, move(y, e, -step), move(y, e, step)]
      y = trials.reduce((a, b) => (objective(b) < objective(a) ? b : a))
    }
    if (y === base) step /= 2
    else {
      // Повторяем движение по образцу, пока значение функции не растёт.
      let prev = base
      for (;;) {
        const trial = move(y, move(y, prev, -1), 1)
        if (objective(trial) > objective(y) || trial.every((v, i) => v === y[i])) break
        prev = y
        y = trial
      }
      base = y
    }
    path.push(base)
  }
  return path
}

function rayMinimum([x, y]: number[], [p, q]: number[]) {
  // На прямой Y = mX + b производная по X — приведённый кубический многочлен.
  if (Math.abs(p) < 1e-15) return [x, 1.5 * x]
  const m = q / p,
    b = y - m * x,
    c = (2 * m * m - 6 * m) / 4,
    d = ((2 * m - 3) * b) / 4
  const slope = (z: number) => z ** 3 + c * z + d
  const limit = 1 + Math.max(Math.abs(c), Math.abs(d))
  const turning = Math.sqrt(Math.max(0, -c / 3))
  const cuts = [-limit, -turning, turning, limit],
    choices: number[][] = []
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      b = cuts[i]
    if (slope(a) * slope(b) > 0) continue
    const z = bisect(slope, a, b)
    if ((z - x) / p > 0) choices.push([z, y + m * (z - x)])
  }
  return choices.sort((a, b) => objective(a) - objective(b))[0]
}

function descent(useHessian: boolean) {
  let x = start
  const path = [x]
  for (let i = 0; i < 1000; i++) {
    const g = grad(x)
    if (Math.hypot(...g) < 1e-7) return path
    const downhill = g.map((v) => -v)
    const p = useHessian
      ? linearSystem(
          [
            [12 * x[0] ** 2, -3],
            [-3, 2],
          ],
          downhill,
        )!
      : downhill
    x = rayMinimum(x, p)
    path.push(x)
  }
  throw Error('Превышен предел шагов')
}
export function paths() {
  const names = ['Хук — Дживс', 'Наискорейший спуск', 'Ньютон']
  return [hooke(), descent(false), descent(true)].map((path, i) => {
    const end = path.at(-1)!
    return { name: names[i], path, end, value: objective(end), norm: Math.hypot(...grad(end)) }
  })
}

export function solid(Q: number) {
  const r = Math.sqrt(Q / (Math.PI * (3 + Math.sqrt(5))))
  return { r, h: r * (1 + 1 / Math.sqrt(5)), k: (2 * r) / Math.sqrt(5), volume: (Q * r) / 3 }
}
