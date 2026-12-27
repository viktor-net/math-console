import test from 'node:test'
import assert from 'node:assert/strict'
import { studies } from '../src/surface/catalog.ts'
import { makeField } from '../src/surface/field.ts'
import { heightScale } from '../src/surface/height.ts'
import { heightTrack } from '../src/surface/heightTrack.ts'
import { taylorStudy } from '../src/surface/methods.ts'
import { growth, invariant } from '../src/surface/models.ts'
import { paths, objective } from '../src/math/search.ts'

test('Шкала выбирает допустимые значения во всех моделях', () => {
  for (const model of [
    ...Object.values(studies),
    taylorStudy(2, Math.PI),
    invariant(0.1),
    growth(0.9, 0.1, false),
  ]) {
    const { track, scale } = makeField(model)
    const { min, initial, max, step } = model.control
    const height = (p: number) => scale.position(model.evaluate(...model.probe(p)))
    for (const start of [min, initial, max]) {
      assert.equal(track.select(track.position(start), start), start)
      const positions = [-0.1, 0, 0.25, 0.5, 0.75, 1, 1.1].map((offset) => {
        const p = track.select(offset, start)
        assert.ok(p >= min && p <= max, model.title)
        const index = (p - min) / step
        assert.ok(Math.abs(index - Math.round(index)) < 1e-8, model.title)
        if (!track.fixed) assert.ok(Math.abs(height(p) - track.position(p)) < 1e-10)
        return track.position(p)
      })
      assert.deepEqual(
        positions,
        [...positions].sort((a, b) => a - b),
        model.title,
      )
      assert.equal(positions[0], positions[1])
      assert.equal(positions[5], positions[6])
      assert.ok(positions[0] < positions[6], model.title)
    }
  }
})

test('Нагрев и остывание связывают шкалу со временем', () => {
  const heat = makeField(studies.heat).track
  assert.equal(heat.select(0, 0.5), 0)
  assert.equal(heat.select(1, 0.5), 1)
  assert.equal(heat.select(1.4718 / 3, 0), 0.5)
  assert.equal(heat.nudge(0.5, 1), 0.51)
  assert.equal(heat.nudge(1, 1), 1)
  const cooling = makeField(studies.cooling).track
  assert.equal(cooling.select(1 / Math.E, 3), 1)
  assert.equal(cooling.select(1, 3), 0)
  assert.equal(cooling.select(0, 0), 4)
  assert.equal(cooling.nudge(1, 1), 0.98)
  assert.equal(cooling.nudge(1, -1), 1.02)
})

test('Одинаковые высоты сохраняют ближайшую ветвь', () => {
  const wave = makeField(studies.wave).track
  assert.equal(wave.select(0.5, 0.25), 0.5)
  assert.equal(wave.select(0.5, 1.75), 1.5)
  assert.equal(wave.select(0, 0.25), 1)
  assert.equal(wave.select(1, 1.75), 2)
  const potential = makeField(studies.potential).track
  assert.equal(potential.select(3 / 8, -0.5), -1)
  assert.equal(potential.select(3 / 8, 0.5), 1)
  const production = makeField(studies.production).track
  assert.equal(production.select(13 / 22, 1), 1.5)
  assert.equal(production.select(13 / 22, 4), 3)
  const taylor = makeField(studies.taylor).track
  assert.equal(taylor.select(1, 0.4), 0.5)
  assert.equal(taylor.select(1, -0.4), -0.5)
})

test('При постоянной высоте меняется параметр сечения', () => {
  for (const model of [studies.roots, studies.generations, studies.first, studies.second]) {
    const { track, inspect } = makeField(model)
    const { min, max, initial } = model.control
    assert.ok(track.fixed)
    assert.equal(track.select(0, initial), min)
    assert.equal(track.select(1, initial), max)
    const p = track.nudge(min, 1)
    assert.ok(p > min && p < max)
    assert.ok(Math.abs(inspect(p).value - inspect(max).value) < 1e-10)
    assert.notDeepEqual(inspect(p).xy, inspect(max).xy)
  }
})

test('Неравномерная шкала учитывает высоты сечения и шагов поиска', () => {
  const cut = heightTrack(
    heightScale(true),
    { label: 'Высота', min: -1.25, max: 1.25, step: 0.05 },
    (z) => z,
  )
  assert.equal(cut.select(0, 0), -1.25)
  assert.equal(cut.select(0.5, -0.5), 0)
  assert.equal(cut.select(0.6, -0.5), 0.5)
  assert.equal(cut.select(1, 0), 1.25)
  assert.equal(cut.nudge(0, -1), -0.05)
  const scale = heightScale(false)
  for (const { path } of paths()) {
    const max = path.length - 1
    const track = heightTrack(scale, { label: 'Шаг', min: 0, max, step: 1 }, (i) => objective(path[i]))
    assert.equal(track.select(1, max), 0)
    assert.equal(track.select(scale.position(objective(path[1])), 0), 1)
    const end = track.select(0, 0)
    assert.ok(Math.abs(objective(path[end]) + 81 / 64) < 1e-10)
  }
})
