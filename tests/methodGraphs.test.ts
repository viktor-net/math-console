import assert from 'node:assert/strict'
import test from 'node:test'
import { branch, F, root } from '../src/math/roots.ts'
import { excess, minimize, quartic, target } from '../src/math/minimum.ts'

test('Для каждой ветви построение даёт фактическое следующее приближение', () => {
  for (let pair = 0; pair < 6; pair++) {
    const { h, dh, phi, fixed } = branch(pair)
    const { reference, results, intervals } = root(pair)
    assert.ok(Math.abs(h(reference)) < 1e-12 && Math.abs(F(reference)) < 1e-11)
    assert.equal(intervals.length, results[0].history.length)
    results.forEach(({ history, estimates }, mode) => {
      assert.equal(estimates.length, history.length)
      history.forEach((x, k) => {
        const estimate = estimates[k]
        if (estimate === null) assert.ok(k === 0 && mode > 1)
        else {
          assert.ok(Math.abs(x - reference) <= estimate + 1e-14)
          assert.equal(estimate <= 1e-4, k === history.length - 1)
        }
        if (mode === 0) {
          const [a, b] = intervals[k]
          assert.ok(h(a) * h(b) < 0 && F(a) * F(b) < 0)
          assert.equal(x, (a + b) / 2)
          assert.equal(estimate, (b - a) / 2)
          if (k) assert.ok(a >= intervals[k - 1][0] && b <= intervals[k - 1][1])
        }
        const next = history[k + 1]
        if (next === undefined) return
        if (mode === 1) assert.ok(Math.abs(h(x) + dh(x) * (next - x)) < 1e-13)
        if (mode === 2) assert.ok(Math.abs(h(fixed) * (x - next) - h(x) * (fixed - next)) < 1e-13)
        if (mode === 3) assert.equal(next, phi(x))
      })
    })
  }
})

test('При увеличении отрезка сохраняются минимум и порядок значений в пробных точках', () => {
  assert.equal(excess(target), 0)
  for (const method of [0, 1, 2, 3]) {
    for (const eps of [1e-2, 1e-3, 1e-4, 1e-5, 1e-6]) {
      const { steps } = minimize(method, eps)
      steps.forEach(({ bounds: [a, b], probes }, i) => {
        for (const x of [a, b, ...probes]) {
          assert.ok(excess(x) >= 0)
          assert.ok(Math.abs(excess(x) - (quartic(x) - quartic(target))) < 5e-14)
        }
        const next = steps[i + 1]
        if (!next) return
        const [l, r] = next.bounds
        assert.ok(a <= l && l <= target && target <= r && r <= b)
        if (method >= 2 && i > 0) {
          assert.equal(probes.filter((x) => steps[i - 1].probes.includes(x)).length, 1)
        }
        const lowest = probes.indexOf(probes.reduce((x, y) => (excess(x) < excess(y) ? x : y)))
        assert.equal(lowest, probes.map(quartic).indexOf(Math.min(...probes.map(quartic))))
      })
    }
  }
})
