import assert from 'node:assert/strict'
import test from 'node:test'
import { predator } from '../src/math/populations.ts'
import { populationCycle, populationsAt } from '../src/surface/dynamics.ts'
import { temperature } from '../src/surface/lectures.ts'

test('Обе проекции используют одно время между узлами с неравномерным шагом', () => {
  const rows = [
    [0, 150, 5],
    [0.125, 100, 8],
    [0.625, 20, 16],
  ]
  assert.deepEqual(populationsAt(rows, 0), [150, 5])
  assert.deepEqual(populationsAt(rows, 0.125), [100, 8])
  assert.deepEqual(populationsAt(rows, 0.25), [80, 10])
  assert.deepEqual(populationsAt(rows, 0.625), [20, 16])
})

test('При обычном и длинном периодах обе вершины сохраняются на одном цикле', () => {
  for (const [q, f] of [
    [1.5, 0.2],
    [0.1, 2],
    [2, 0.1],
  ]) {
    const { path, mean, period } = predator(q, f)
    const { points, preyPeak, predatorPeak, maxN, maxC } = populationCycle(path)
    assert.ok(preyPeak < period && period < predatorPeak && predatorPeak < 1.5 * period)
    assert.deepEqual(points[0], path[0])
    assert.deepEqual(points.at(-1), path.at(-1))
    assert.ok(points.some(([t]) => t === preyPeak))
    assert.ok(points.some(([t]) => t === predatorPeak))
    const [n, cAtMax] = populationsAt(path, preyPeak)
    const [nAtMax, c] = populationsAt(path, predatorPeak)
    assert.equal(n, maxN)
    assert.equal(c, maxC)
    // В вершине N обращается в нуль N′, в вершине C — C′.
    // Допуск в 2 % учитывает выбор ближайшего узла расчёта.
    assert.ok(Math.abs(cAtMax / 4 - 1) < 0.02)
    assert.ok(Math.abs(nAtMax / mean - 1) < 0.02)
  }
})

test('Профиль нагрева сохраняет начальную синусоиду и равенство температур на концах', () => {
  for (const x of [0, Math.PI / 4, Math.PI / 2, Math.PI])
    assert.ok(Math.abs(temperature(x, 0) - Math.sin(x)) < 1e-12)
  for (const t of [0, 0.01, 0.5, 1]) {
    assert.equal(temperature(0, t), t * t)
    assert.ok(Math.abs(temperature(Math.PI, t) - t * t) < 1e-12)
  }
})
