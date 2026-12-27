import { clamp } from './geometry.ts'
import type { HeightScale } from './height.ts'

type Parameter = { label: string; min: number; max: number; step: number }
const tolerance = 1e-12

// Берём только те точки, которые можно выбрать основным ползунком.
// Расстояния измеряем на самой шкале, в том числе при неравномерных делениях.
export function heightTrack(scale: HeightScale, control: Parameter, height: (p: number) => number) {
  const { min, max, step, label } = control
  const last = Math.round((max - min) / step)
  const parameter = (i: number) => Number((min + i * step).toFixed(8))
  const index = (p: number) => clamp(Math.round((p - min) / step), 0, last)
  const positions = Array.from({ length: last + 1 }, (_, i) => scale.position(height(parameter(i))))
  const low = Math.min(...positions)
  const high = Math.max(...positions)
  // В корнях и точках равновесия высота постоянна. Отдельная ручка
  // управляет параметром сечения, а метка высоты остаётся на своём месте.
  const fixed = high - low < 1e-10
  const position = (p: number) => (fixed ? index(p) / last : positions[index(p)])

  function select(offset: number, current: number) {
    if (fixed) return parameter(Math.round(clamp(offset) * last))
    const target = clamp(offset, low, high)
    const start = index(current)
    if (Math.abs(target - positions[start]) < tolerance) return current
    // У одного уровня может быть несколько прообразов. Ищем ближайший
    // к текущему параметру интервал, чтобы не перескакивать между ветвями.
    for (let distance = 1; distance <= last; distance++) {
      for (const direction of [1, -1]) {
        const i = start + direction * distance
        if (i < 0 || i > last) continue
        const j = i - direction
        const a = positions[i] - target
        const b = positions[j] - target
        if (Math.abs(a) < tolerance) return parameter(i)
        if (a * b < 0) return parameter(Math.abs(a) < Math.abs(b) ? i : j)
      }
    }
    return current
  }

  function nudge(current: number, direction: number) {
    const start = index(current)
    if (fixed) return parameter(clamp(start + direction, 0, last))
    for (let distance = 1; distance <= last; distance++) {
      for (const i of [start + distance, start - distance]) {
        if (i < 0 || i > last) continue
        if ((positions[i] - positions[start]) * direction > tolerance) return parameter(i)
      }
    }
    return current
  }
  return { scale, label, fixed, low, high, position, select, nudge }
}

export type HeightTrack = ReturnType<typeof heightTrack>
