import { grad, objective } from '../math/search.ts'
import type { Point } from '../math/common.ts'

export const minimum = -81 / 64
export const upperLevel = (section: boolean) => (section ? 2.5 : 21)
export const xMin = Math.sqrt(9 / 8)
export const floorZ = -5.4
export const size = 144
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export type Position = [number, number, number]
export type Vertex = {
  x: number
  y: number
  z: number
  light: number
  phase: number
  u: number
  v: number
  depth: number
}

// Координаты плоскости вдоль прямой y = 3x/2 и поперёк неё.
export const corners: Point[] = [
  [-1.94, -1.69],
  [1.94, -1.69],
  [1.94, 1.69],
  [-1.94, 1.69],
  [-1.94, -1.69],
].map(([u, v]) => [u - v / 3, u * 1.5 + v / 2])

// Из f = (y − 3x/2)² + (x² − 9/8)² − 81/64 получаем обе ветви линии уровня.
export function contoursAt(level: number): Position[][] {
  if (level < minimum) return []
  const d = Math.sqrt(level - minimum),
    a = Math.sqrt(Math.max(0, 9 / 8 - d)),
    b = Math.sqrt(9 / 8 + d)
  const spans =
    level <= 0
      ? [
          [-b, -a],
          [a, b],
        ]
      : [[-b, b]]
  return spans.map(([lo, hi]) =>
    Array.from({ length: 321 }, (_, i) => {
      const x = mix(lo, hi, 0.5 - 0.5 * Math.cos((Math.PI * i) / 160))
      const y = 1.5 * x + (i < 160 ? 1 : -1) * Math.sqrt(Math.max(0, level - objective([x, 1.5 * x])))
      return [x, y, level]
    }),
  )
}

function searchLimit(section: boolean) {
  return section ? Math.sqrt(9 / 8 + Math.sqrt(upperLevel(section) - minimum)) : 1.82
}

function searchSlice(x: number, section: boolean): Point {
  const v = Math.sqrt(Math.max(0, upperLevel(section) - minimum - (x * x - 9 / 8) ** 2))
  return section
    ? [1.5 * x - v, 1.5 * x + v]
    : [Math.max(-3.4, 1.5 * x - 1.95), Math.min(3.35, 1.5 * x + v)]
}

export function onSearchSurface([x, y]: Point, section: boolean) {
  if (Math.abs(x) > searchLimit(section)) return false
  const [lo, hi] = searchSlice(x, section)
  return y >= lo && y <= hi
}

// В окрестности минимумов увеличиваем масштаб высоты. Вычисляем z по исходной функции.
export function buildMesh(section: boolean) {
  const stretch = section ? 0.62 : 0.151
  const limit = searchLimit(section)
  const points: Vertex[] = []
  for (let i = 0; i <= size; i++) {
    const x = limit * (section ? Math.sin(Math.PI * (i / size - 0.5)) : (2 * i) / size - 1)
    const [lo, hi] = searchSlice(x, section)
    for (let j = 0; j <= size; j++) {
      const y = mix(lo, hi, j / size)
      const z = objective([x, y])
      const [gx, gy] = grad([x, y])
      const dx = (gx * stretch) / 1.5,
        dy = gy * stretch
      const light = (0.55 * dx + 0.28 * dy + 0.78) / Math.hypot(1, dx, dy)
      const phase =
        256 * (0.15 * x + 0.075 * y + 0.038 * stretch * z + 0.026 * Math.sin(1.7 * y - 0.8 * x))
      points.push({ x, y, z, light, phase, u: 0, v: 0, depth: 0 })
    }
  }
  return { section, stretch, points, floor: floorZ, normalized: false }
}
export type Mesh = ReturnType<typeof buildMesh>

export function camera(
  mesh: Mesh,
  w: number,
  h: number,
  yaw: number,
  pitch: number,
  stride = 1,
  zoom = 1,
) {
  const { section, stretch, points, floor } = mesh
  const ax = Math.cos(yaw),
    ay = Math.sin(yaw),
    up = Math.cos(pitch),
    forward = Math.sin(pitch)
  let l = Infinity,
    r = -Infinity,
    t = Infinity,
    b = -Infinity
  for (let i = 0; i <= size; i += stride)
    for (let j = 0; j <= size; j += stride) {
      const p = points[i * (size + 1) + j]
      const d = -ay * 1.5 * p.x + ax * p.y,
        u = ax * 1.5 * p.x + ay * p.y,
        v = -d * forward - stretch * p.z * up
      l = Math.min(l, u)
      r = Math.max(r, u)
      t = Math.min(t, v)
      b = Math.max(b, section ? v : -d * forward - stretch * floor * up)
    }
  if (section) {
    for (const [x, y] of corners) {
      const u = ax * 1.5 * x + ay * y,
        v = -(-ay * 1.5 * x + ax * y) * forward
      l = Math.min(l, u)
      r = Math.max(r, u)
      t = Math.min(t, v - 1.25 * stretch * up)
      b = Math.max(b, v + 1.25 * stretch * up)
    }
  }
  const scale = zoom * Math.min((w - (w < 450 ? 32 : 60)) / (r - l), (h - 58) / (b - t))
  const ox = (w - scale * (l + r)) / 2,
    oy = (h - scale * (b + t)) / 2 + (section ? -5 : 2)
  const project = (x: number, y: number, z = objective([x, y])): Point => [
    ox + scale * (ax * 1.5 * x + ay * y),
    oy - scale * ((-ay * 1.5 * x + ax * y) * forward + stretch * z * up),
  ]
  function fromScreen(x: number, y: number, depth: number, level?: number): Position {
    const u = (x - ox) / scale,
      v = (y - oy) / scale
    const d = level == null ? -v * forward - depth * up : -(v + stretch * level * up) / forward
    return [(u * ax - d * ay) / 1.5, u * ay + d * ax, level ?? (depth * forward - v * up) / stretch]
  }
  return {
    ax,
    ay,
    up,
    forward,
    scale,
    ox,
    oy,
    project,
    fromScreen,
    marginX: ox + scale * l,
    marginY: (h - scale * (b - t)) / 2,
  }
}
export type View = ReturnType<typeof camera>
