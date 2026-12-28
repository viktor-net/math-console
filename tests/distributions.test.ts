import test from 'node:test'
import assert from 'node:assert/strict'
import { applicants, ratingIntervals } from '../src/math/distributions.ts'

test('Для набора 75 человек точный порог достигается при 100 сдающих, приближённый при 101', () => {
  const cases = [99, 100, 101].map(applicants)
  for (const { n, probabilities } of cases) {
    assert.ok(Math.abs(probabilities.reduce((s, p) => s + p, 0) - 1) < 1e-12)
    assert.ok(Math.abs(probabilities.reduce((s, p, k) => s + p * k, 0) - n * 0.8) < 1e-10)
  }
  assert.equal(cases.find((r) => r.exact >= 0.9)?.n, 100)
  assert.equal(cases.find((r) => r.approximate >= 0.9)?.n, 101)
  assert.ok(Math.abs(cases[0].exact - 0.87962) < 5e-6)
  assert.ok(Math.abs(cases[1].exact - 0.91252) < 5e-6)
  assert.ok(Math.abs(cases[1].approximate - 0.8943502263) < 1e-8)
})

test('При группировке рейтингов сохраняются площадь гистограммы и сумма ожидаемых частот', () => {
  for (const width of [5, 10, 20] as const) {
    const groups = ratingIntervals(width)
    assert.equal(
      groups.reduce((sum, g) => sum + g.density * width, 0),
      10,
    )
    assert.ok(Math.abs(groups.reduce((sum, g) => sum + g.expected, 0) - 10) < 1e-12)
  }
  const groups = ratingIntervals(10)
  assert.deepEqual(
    groups.map((g) => g.count),
    [4, 2, 2, 2],
  )
  assert.deepEqual(
    groups.map((g) => +g.expected.toFixed(3)),
    [3.385, 3.113, 2.324, 1.178],
  )
  assert.deepEqual(
    ratingIntervals(5).map((g) => g.count),
    [3, 1, 2, 0, 2, 0, 0, 2],
  )
})
