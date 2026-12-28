import test from 'node:test'
import assert from 'node:assert/strict'
import {
  graphKey,
  initialMethod,
  modelEntry,
  graphUrl,
  sections,
  studies,
  experiments,
  graphTopic,
  graphAnchor,
  chapterGraphUrl,
} from '../src/surface/catalog.ts'
import { makeField, type Study } from '../src/surface/field.ts'
import { taylorStudy } from '../src/surface/methods.ts'
import { invariant } from '../src/surface/models.ts'
import { original, taylor } from '../src/math/approx.ts'
import { target, quartic } from '../src/math/minimum.ts'
import { F } from '../src/math/roots.ts'
import { camera, mix } from '../src/surface/geometry.ts'
import { calculatePoint, coordinate } from '../src/surface/point.ts'

function near(v: number, expected: number, eps = 1e-8) {
  assert.ok(Math.abs(v - expected) < eps, v + ' ≠ ' + expected)
}

test('В каталоге каждой главе соответствует группа с уникальными адресами графиков', () => {
  assert.equal(sections.length, 12)
  const ids = sections.flatMap((group) => group.topics.flatMap((t) => t.models))
  assert.deepEqual(
    [...ids].sort(),
    [...Object.keys(studies), ...Object.keys(experiments), 'search'].sort(),
  )
  assert.deepEqual(
    ids.filter((id) => graphTopic(id).legacy),
    ['roots', 'minimum'],
  )
  for (const id of ids) {
    assert.equal(graphKey(graphUrl(id)), id)
    assert.equal(graphAnchor(chapterGraphUrl(id)), id)
    const { related, practice, solution } = graphTopic(id)
    for (const [section] of related ?? [])
      assert.equal(graphAnchor(chapterGraphUrl(id, 'theory', section)), id)
    if (practice) assert.equal(graphAnchor(chapterGraphUrl(id, practice[0])), id)
    if (solution) assert.equal(graphAnchor(chapterGraphUrl(id, 'solution')), id)
    assert.equal(graphAnchor(chapterGraphUrl(id, 'theory', 999)), null)
  }
  assert.equal(graphKey('#/graphs'), 'length')
  assert.equal(graphKey('#/l9/lab'), null)
})

test('Координаты принимают дроби и кратные π', () => {
  for (const [input, expected] of [
    ['0', 0],
    ['  −0,8 ', -0.8],
    ['+.25', 0.25],
    ['1/12', 1 / 12],
    ['-π/2', -Math.PI / 2],
    ['2pi', 2 * Math.PI],
    ['PI', Math.PI],
  ] as const)
    assert.equal(coordinate(input), expected)
  for (const input of ['', ' ', '-', '.', '1.2,3', '/2', '1/0', 'NaN', 'Infinity', '1+2'])
    assert.equal(coordinate(input), null)
})

test('Расчёт точки учитывает границы поверхности и ограничения модели', () => {
  assert.equal(calculatePoint('heat', [0, 0])?.value, 0)
  assert.equal(calculatePoint('heat', [Math.PI, 1])?.visible, true)
  assert.equal(calculatePoint('heat', [-0.001, 0]), null)
  assert.equal(calculatePoint('heat', [0, 1.001]), null)
  assert.equal(calculatePoint('gaussian', [0, 0]), null)
  const outside = calculatePoint('length', [3, 4])!
  assert.equal(outside.value, 5)
  assert.equal(outside.visible, false)
  assert.match(outside.note, /за пределами/)
  assert.equal(calculatePoint('search', [-1, 3])?.visible, true)
  assert.equal(calculatePoint('search', [-1, 3], true)?.visible, false)
  assert.equal(calculatePoint('search', [0, 0], true)?.visible, true)
  assert.equal(calculatePoint('search', [0, -2])?.visible, false)
  assert.equal(calculatePoint('search', [2, 3])?.visible, false)
  assert.equal(calculatePoint('search', [1e100, 0]), null)
  assert.equal(calculatePoint('production', [2, 4])?.note, '')
  assert.match(calculatePoint('production', [2.1, 4])!.note, /запас ресурсов/)
  assert.match(calculatePoint('production', [1, 5])!.note, /запас ресурсов/)
  assert.equal(calculatePoint('utility', [20, 20])?.note, '')
  assert.match(calculatePoint('utility', [20, 21])!.note, /превышает бюджет/)
  assert.match(calculatePoint('utility', [19, 20])!.note, /не полностью/)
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

test('Переход из темы открывает именно её метод', () => {
  for (const [key, section, method] of [
    ['algorithm', 2, 0],
    ['algorithm', 3, 1],
    ['algorithm', 4, 2],
    ['algorithm', 5, 3],
    ['interval', 3, 0],
    ['interval', 4, 2],
    ['search', 2, 0],
    ['search', 3, 1],
    ['search', 4, 2],
  ] as const) {
    const { href } = modelEntry(key, section)
    assert.equal(graphKey(href), key)
    assert.equal(initialMethod(key, href), method)
  }
  assert.equal(graphKey('#/graphs/heat?method=newton'), null)
  assert.equal(graphKey('#/graphs/algorithm?method=mistake'), null)
})
