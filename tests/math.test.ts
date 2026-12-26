import test from 'node:test'
import assert from 'node:assert/strict'
import { bisect, linearSystem, range } from '../src/math/common.ts'
import { eliminate, iterate, spectrum, residual } from '../src/math/linear.ts'
import {
  taylor,
  fourier,
  functions,
  lagrange,
  newton,
  chebyshev,
  randomNodes,
  errors,
  original,
} from '../src/math/approx.ts'
import { root, F } from '../src/math/roots.ts'
import { minimize, target, quartic } from '../src/math/minimum.ts'
import { paths, solid, objective } from '../src/math/search.ts'
import { cutting, direct, penalties } from '../src/math/constraints.ts'
import { generations, competition, predator } from '../src/math/populations.ts'

function close(x: number, y: number, d = 1e-8) {
  assert.ok(Math.abs(x - y) < d, `Ожидалось ${y}, получено ${x}`)
}
test('СЛАУ', () => {
  const { stages, x } = eliminate()
  assert.deepEqual(stages[2][2], [0, 0, 294407, 1245580])
  assert.deepEqual(
    x.map((v) => Math.round(v * 9497)),
    [-11738, -13591, 40180],
  )
  assert.ok(residual(x) < 1e-13)
  assert.deepEqual(
    linearSystem(
      [
        [0, 1],
        [1, 1],
      ],
      [3, 4],
    ),
    [1, 3],
  )
  assert.equal(
    linearSystem(
      [
        [1, 2],
        [2, 4],
      ],
      [1, 2],
    ),
    null,
  )
  for (const seidel of [true, false]) {
    for (const eps of [1e-4, 1e-6, 1e-8, 1e-10]) {
      const log = iterate(seidel, eps)
      if (eps === 1e-8) assert.equal(log.length - 1, seidel ? 9 : 15)
      assert.ok(log.at(-1)!.bound <= eps && log.at(-2)!.bound > eps)
      log.at(-1)!.x.forEach((v, j) => close(v, x[j], eps))
    }
  }
  const pairs = spectrum()
  assert.equal(pairs.length, 3)
  close(pairs[0].lambda[0], 9.9032912822)
  close(pairs[1].lambda[1], 0.81134555695)
  close(pairs[2].lambda[1], -pairs[1].lambda[1])
  for (const p of pairs) {
    assert.ok(p.error < 1e-12)
    close(p.vector[2][0], 1)
  }
})
test('Приближения', () => {
  close(errors(original, taylor(5), -1, 1).max, 0.38388, 1e-6)
  close(errors(original, taylor(5), -Math.PI, Math.PI).max, 489.586395, 1e-6)
  for (const k of range(6)) {
    close(fourier(k)(Math.PI), 3)
    close(fourier(k)(-Math.PI), 3)
    close(taylor(k)(0), 3)
  }
  close(fourier(5)(Math.PI / 2), 3 + 2 - 5 / 3 + 0.4)
  functions.forEach((f, i) => {
    const polynomials = [lagrange(f, 3), lagrange(f, 4), newton(f, randomNodes), newton(f, chebyshev)]
    const expected = i
      ? [0.275732, 0.009391, 0.102279, 0.005751]
      : [0.284476, 0.341688, 1.568524, 0.207897]
    polynomials.forEach(({ nodes, evaluate }, j) => {
      nodes.forEach((x) => close(evaluate(x), f(x)))
      close(errors(f, evaluate, 0, 2).max, expected[j], 1e-6)
    })
  })
})
test('Корни', () => {
  assert.equal(
    bisect((x) => x, 0, 1),
    0,
  )
  assert.equal(
    bisect((x) => x, -1, 0),
    0,
  )
  assert.throws(() => bisect((x) => x ** 2 + 1, -1, 1))
  const expected = [1.1832071966, 2.2574379713, 3.958914491, 5.4811412066, 7.078562967, 8.632670258]
  expected.forEach((v, i) => {
    const { a, b, reference, results } = root(i)
    close(reference, v)
    assert.ok(F(a) * F(b) < 0)
    close(F(-reference), 0)
    assert.equal(results.length, 4)
    for (const r of results) {
      assert.ok(r.error < 1e-4)
      assert.ok(r.history.every((x) => x >= a && x <= b))
    }
  })
})
test('Минимум', () => {
  close(12 * target ** 3, 37)
  close(quartic(target), -27.3896243035)
  assert.throws(() => minimize(0, 0))
  assert.throws(() => minimize(1, 1))
  for (const i of range(4))
    for (const eps of [1e-2, 1e-3, 1e-4, 1e-5, 1e-6]) {
      const { calls, steps, x, y } = minimize(i, eps)
      if (eps === 1e-6) {
        assert.equal(calls, [43, 43, 33, 30][i])
        assert.equal(steps.length - 1, [21, 21, 31, 29][i])
      }
      close(x, target, eps)
      close(y, quartic(x))
      let prev = Infinity
      for (const {
        bounds: [a, b],
        probes,
      } of steps) {
        assert.ok(a <= target && target <= b && b - a < prev)
        assert.ok(probes.every((z) => a <= z && z <= b))
        prev = b - a
      }
    }
})
test('Траектории', () => {
  const results = paths()
  assert.deepEqual(
    results.map((r) => r.path.length - 1),
    [43, 39, 3],
  )
  results.forEach((r, i) => {
    assert.deepEqual(r.path[0], [-1, 3])
    close(r.value, -81 / 64)
    close(r.end[0], (i === 2 ? -1 : 1) * Math.sqrt(9 / 8), 1e-6)
    close(r.end[1], 1.5 * r.end[0], 1e-6)
    assert.ok(r.norm < 1e-6)
    assert.ok(r.path.every((p, j) => !j || objective(p) <= objective(r.path[j - 1]) + 1e-12))
  })
  for (const Q of [1, 100, 500]) {
    const { r, k, h, volume } = solid(Q)
    close(Math.PI * r * (r + 2 * h + Math.hypot(r, k)), Q)
    close(Math.PI * r * r * (h + k / 3), volume)
  }
})
test('Ограничения', () => {
  for (const table of [true, false]) {
    const p = cutting(table)
    assert.deepEqual(p.made, [90, 96, 88, 56])
    assert.equal(p.sheets, 108)
    assert.equal(p.lower, table ? 472 : 542)
    assert.equal(p.actual, 542)
    assert.equal(p.plan[12], table ? 1 : 0)
  }
  const result = direct()
  assert.deepEqual(
    result.map((r) => r.path.length - 1),
    [280, 3, 78],
  )
  for (const r of result) {
    close(r.value, 41 / 6, 1e-6)
    for (const [x, y, z] of r.path) assert.ok(x + y + z >= 3 - 1e-9 && 2 * x - y + z >= 5 - 1e-9)
  }
  for (const inside of [true, false]) {
    const log = penalties(inside)
    assert.equal(log.at(-1)!.param, inside ? 1e-9 : 1e9)
    close(log.at(-1)!.value, inside ? 16.75 : 41 / 6)
    assert.ok(log.at(-1)!.gap < 2e-9)
    assert.ok(log.every((r, i) => r.gap > 0 && (!i || r.gap < log[i - 1].gap)))
  }
})
test('Популяции', () => {
  for (const a of [0.1, 0.5, 10]) close(generations(a, 2, 2).values.at(-1)!, 1 / a)
  assert.deepEqual(
    [2, 4, 5, 5.25, 5.5, 6].map((b) => generations(0.5, b, 2).period),
    [1, 0, 2, 4, 8, 0],
  )
  close(generations(0.5, 2, 1).values[100], 0.0198, 1e-5)
  close(generations(0.5, 2, 4).values.at(-1)!, 2 * Math.sqrt(3))
  const r = competition(0.5, 0.3, 200, 100)
  close(r.path.at(-1)![1], 58.82352941, 1e-5)
  close(r.limit[1], 182.35294118)
  assert.deepEqual(competition(0.9, 0.9, 200, 100).limit, [0, 200])
  const boundary = competition(0.75, 0.5, 150, 150)
  assert.equal(boundary.limit[0], 0)
  close(boundary.path.at(-1)![1], 3.21137, 1e-5)
  const p = predator(1.5, 0.2)
  assert.equal(p.mean, 15)
  close(p.period, 7.5326386, 1e-6)
  assert.ok(p.drift < 1e-8)
  close(predator(0.1, 2).logMin, -649.499, 0.001)
})
