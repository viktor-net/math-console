import type { Point } from '../math/common.ts'
import { mix, size, type Mesh, type Position, type Vertex } from './geometry.ts'
import { linearScale } from './height.ts'
import { heightTrack } from './heightTrack.ts'

export type Study = {
  title: string
  formula: string
  note: string
  axes: [string, string, string]
  x: Point
  y: Point
  z: Point
  evaluate: (x: number, y: number) => number
  control: { label: string; min: number; max: number; step: number; initial: number }
  probe: (parameter: number) => Point
  // По умолчанию вдоль сечения меняется x при фиксированном y.
  trace?: (parameter: number) => Point[]
  reference?: Point[]
  markX?: boolean
}

export function sample(fn: (t: number) => Point, count = 240) {
  return Array.from({ length: count + 1 }, (_, i) => fn(i / count))
}

export type FieldFrame = {
  axes: Study['axes']
  point: Position
  label: string
  curve: Position[]
  reference?: Position[]
}

// Отделяем диапазоны физических величин от координат камеры. Высота сетки
// и линии сечения вычисляется одной функцией, включая концы отрезков.
export function makeField(study: Study) {
  const scale = linearScale(...study.z)
  const { x, y, evaluate } = study
  const track = heightTrack(scale, study.control, (p) => evaluate(...study.probe(p)))
  const toScene = ([u, v]: Point): Position => [
    3.2 * ((u - x[0]) / (x[1] - x[0]) - 0.5),
    4.8 * ((v - y[0]) / (y[1] - y[0]) - 0.5),
    scale.position(evaluate(u, v)),
  ]
  function build(): Mesh {
    const points: Vertex[] = []
    const stretch = 2.85
    for (let i = 0; i <= size; i++) {
      const u = mix(...x, i / size)
      for (let j = 0; j <= size; j++) {
        const [px, py, z] = toScene([u, mix(...y, j / size)])
        const phase = 256 * (0.175 * px + 0.1 * py + 0.085 * z + 0.03 * Math.sin(1.7 * py - px))
        points.push({ x: px, y: py, z, phase, light: 0, u: 0, v: 0, depth: 0 })
      }
    }
    const at = (i: number, j: number) => points[i * (size + 1) + j].z
    // Центральные разности учитывают разный масштаб по вертикали и горизонтали.
    for (let i = 0; i <= size; i++)
      for (let j = 0; j <= size; j++) {
        const a = Math.max(0, i - 1),
          b = Math.min(size, i + 1)
        const c = Math.max(0, j - 1),
          d = Math.min(size, j + 1)
        const dx = ((at(b, j) - at(a, j)) * stretch * size) / (4.8 * (b - a))
        const dy = ((at(i, d) - at(i, c)) * stretch * size) / (4.8 * (d - c))
        points[i * (size + 1) + j].light = (0.55 * dx + 0.28 * dy + 0.78) / Math.hypot(1, dx, dy)
      }
    return { points, floor: -0.14, stretch, section: false, normalized: true }
  }
  const reference = study.reference?.map(toScene)
  function inspect(parameter: number) {
    const xy = study.probe(parameter)
    const value = evaluate(...xy)
    const line = study.trace?.(parameter) ?? sample((t) => [mix(...x, t), parameter])
    return { xy, value, point: toScene(xy), curve: line.map(toScene), reference }
  }
  return { scale, track, build, inspect, toScene }
}
