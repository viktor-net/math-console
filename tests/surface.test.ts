import test from 'node:test'
import assert from 'node:assert/strict'
import { objective } from '../src/math/search.ts'
import { buildMesh, camera, contoursAt, minimum } from '../src/surface/geometry.ts'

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
