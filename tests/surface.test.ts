import test from 'node:test'
import assert from 'node:assert/strict'
import { objective } from '../src/math/search.ts'
import { buildMesh, camera, contoursAt, minimum } from '../src/surface/geometry.ts'
import { heightColor, heightScale } from '../src/surface/height.ts'

test('Цвета высот совпадают в обоих видах, метка перемещается от минимума к верхнему уровню', () => {
  const full = heightScale(false)
  const detail = heightScale(true)
  for (const scale of [full, detail]) {
    assert.equal(scale.position(minimum), 0)
    assert.equal(scale.position(scale.max), 1)
    assert.ok(scale.ticks.some(({ z }) => z === 0))
    for (let i = 0; i < 50; i++) {
      const z = (i - 25) / 20
      assert.ok(scale.position(z) < scale.position(z + 0.05))
    }
  }
  for (const { z, offset } of detail.ticks) {
    assert.ok(Math.abs(full.position(z) - offset * full.position(detail.max)) < 1e-10)
  }
  const [lowR, , lowB] = heightColor(minimum)
  const [zeroR, zeroG, zeroB] = heightColor(0)
  assert.ok(lowB > lowR)
  assert.ok(zeroG > zeroR && zeroB > zeroR)
  for (const z of [detail.max, full.max]) {
    const [r, g, b] = heightColor(z)
    assert.ok(r > g && r > b)
  }
})

test('Линии сечения замкнуты, лежат на заданной высоте и сходятся в седле при c = 0', () => {
  assert.deepEqual(contoursAt(minimum - 0.01), [])
  for (let i = -25; i <= 25; i++) {
    const c = i / 20
    const loops = contoursAt(c)
    assert.equal(loops.length, c > 0 ? 1 : 2)
    for (const loop of loops) {
      const first = loop[0],
        last = loop.at(-1)!
      assert.ok(Math.hypot(first[0] - last[0], first[1] - last[1]) < 1e-6)
      assert.equal(
        loop.some(([x, y]) => Math.hypot(x, y) < 1e-8),
        c === 0,
      )
      for (const [x, y, z] of loop) {
        assert.equal(z, c)
        assert.ok(Math.abs(objective([x, y]) - c) < 1e-10)
        assert.ok(Math.abs(y - 1.5 * x) <= 1.69 && Math.abs(x / 2 + y / 3) <= 1.94)
      }
    }
  }
})

test('Масштаб меняет проекцию относительно центра, сохраняя координаты точки под курсором', () => {
  for (const section of [false, true]) {
    const mesh = buildMesh(section)
    for (const pitch of [0.52, Math.PI / 2]) {
      const base = camera(mesh, 640, 380, 0.68, pitch)
      const p = mesh.points[5173]
      const [x, y] = base.project(p.x, p.y, p.z)
      const depth = -(base.ax * p.y - base.ay * 1.5 * p.x) * base.up + mesh.stretch * p.z * base.forward
      for (const zoom of [0.5, 1.1, 2]) {
        const view = camera(mesh, 640, 380, 0.68, pitch, 1, zoom)
        const [u, v] = view.project(p.x, p.y, p.z)
        const cy = 190 + (section ? -5 : 2)
        assert.ok(Math.abs((x - 320) * zoom - (u - 320)) < 1e-8)
        assert.ok(Math.abs((y - cy) * zoom - (v - cy)) < 1e-8)
        const [a, b, c] = view.fromScreen(u, v, depth)
        assert.ok(Math.hypot(a - p.x, b - p.y, c - p.z) < 1e-9)
      }
    }
  }
})

test('По положению курсора восстанавливается точка плоскости при повороте камеры', () => {
  const mesh = buildMesh(true)
  for (const [w, h] of [
    [250, 268],
    [704, 395],
  ]) {
    for (const yaw of [-1.4, 0.68, 1.3, 2.7]) {
      for (const pitch of [0.17, 0.53, 1.18, Math.PI / 2]) {
        const view = camera(mesh, w, h, yaw, pitch)
        for (const loop of contoursAt(-0.5)) {
          for (const [x, y, z] of loop) {
            const [u, v] = view.project(x, y, z)
            assert.ok(u > 0 && u < w && v > 0 && v < h)
            const p = view.fromScreen(u, v, 0, z)
            assert.ok(Math.hypot(x - p[0], y - p[1]) < 1e-10)
          }
        }
      }
    }
  }
})
