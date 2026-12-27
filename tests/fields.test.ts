import test from 'node:test'
import assert from 'node:assert/strict'
import { graphKey, graphUrl, sections, studies } from '../src/surface/catalog.ts'
import { makeField, type Study } from '../src/surface/field.ts'
import { taylorStudy } from '../src/surface/methods.ts'
import { invariant } from '../src/surface/models.ts'
import { original, taylor } from '../src/math/approx.ts'
import { target, quartic } from '../src/math/minimum.ts'
import { F } from '../src/math/roots.ts'
import { camera, mix } from '../src/surface/geometry.ts'

function near(v: number, expected: number, eps = 1e-8) {
  assert.ok(Math.abs(v - expected) < eps, v + ' ≠ ' + expected)
}

test('В каталоге каждой главе соответствует группа с уникальными адресами графиков', () => {
  assert.equal(sections.length, 12)
  const ids = sections.flatMap((group) => group.models)
  assert.deepEqual([...ids].sort(), [...Object.keys(studies), 'search'].sort())
  for (const id of ids) assert.equal(graphKey(graphUrl(id)), id)
  assert.equal(graphKey('#/graphs'), 'search')
  assert.equal(graphKey('#/l9/lab'), null)
})

test('Высоты, координаты сечений и точки на поверхности остаются в пределах шкал', () => {
  for (const model of Object.values<Study>(studies)) {
    const field = makeField(model)
    const { min, max, initial } = model.control
    function check(x: number, y: number) {
      const z = model.evaluate(x, y)
      for (const [v, [a, b]] of [
        [x, model.x],
        [y, model.y],
        [z, model.z],
      ] as const)
        assert.ok(v >= a - 1e-8 && v <= b + 1e-8, model.title + ' ' + v + ' вне [' + a + ', ' + b + ']')
    }
    for (let i = 0; i <= 48; i++)
      for (let j = 0; j <= 48; j++) check(mix(...model.x, i / 48), mix(...model.y, j / 48))
    model.reference?.forEach((p) => check(...p))
    for (const level of [min, initial, max]) {
      check(...model.probe(level))
      model.trace?.(level).forEach((p) => check(...p))
      const { point, value, curve } = field.inspect(level)
      near(point[2], field.scale.position(value))
      assert.ok(curve.length > 1)
    }
  }
})

test('При повороте камеры координаты точки восстанавливаются для произвольного масштаба', () => {
  const field = makeField(studies.gaussian)
  const mesh = field.build()
  const p = mesh.points[7142]
  const view = camera(mesh, 800, 400, 1.3, 0.6)
  const screen = view.project(p.x, p.y, p.z)
  const depth = -(-view.ay * 1.5 * p.x + view.ax * p.y) * view.up + mesh.stretch * p.z * view.forward
  const restored = view.fromScreen(...screen, depth)
  restored.forEach((v, i) => near(v, [p.x, p.y, p.z][i]))
})

test('Сечения норм и замкнутые циклы имеют постоянную высоту', () => {
  for (const model of [studies.length, studies.sum, studies.max, invariant(0.1), invariant(2)]) {
    for (const p of [model.control.min, model.control.initial, model.control.max]) {
      const points = model.trace!(p)
      const z = model.evaluate(...model.probe(p))
      for (const xy of points) near(model.evaluate(...xy), z)
      points[0].forEach((v, i) => near(v, points.at(-1)![i]))
    }
  }
})

test('Температура соответствует начальным и граничным условиям, струна возвращается в исходное положение', () => {
  for (const x of [0, 0.5, 1, Math.PI]) {
    near(studies.heat.evaluate(x, 0), Math.sin(x))
    near(studies.heat.evaluate(0, x), x * x)
    near(studies.heat.evaluate(Math.PI, x), x * x)
    near(studies.wave.evaluate(x, 0), studies.wave.evaluate(x, 2 * Math.PI))
  }
})

test('Числовые ориентиры совпадают с задачами глав', () => {
  const {
    gaussian,
    statistics,
    residual,
    roots,
    minimum,
    constraints,
    generations,
    production,
    utility,
  } = studies
  near(gaussian.evaluate(0, 1), 1 / Math.sqrt(2 * Math.PI))
  near(statistics.evaluate(...statistics.probe(10)), 3 / Math.sqrt(2))
  near(residual.evaluate(...residual.probe(0)), 0)
  near(F(roots.probe(1)[0]), 0)
  near(minimum.probe(37)[0], target)
  near(minimum.evaluate(...minimum.probe(37)), quartic(target))
  near(constraints.evaluate(...constraints.probe(0)), 41 / 6)
  near(generations.evaluate(...generations.probe(4)), 2)
  near(production.evaluate(...production.probe(2)), 14)
  near(utility.evaluate(...utility.probe(20)), 20)
})

test('При нулевом центре сечение погрешности совпадает с исходным рядом Маклорена', () => {
  for (let n = 0; n <= 5; n++) {
    const model = taylorStudy(n, Math.PI)
    for (const x of [-2, -1, 0, 1, 2]) {
      near(model.evaluate(x, 0), Math.abs(original(x) - taylor(n)(x)))
      near(model.evaluate(x, x), 0)
    }
  }
})
