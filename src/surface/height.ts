import { clamp, minimum, mix, upperLevel } from './geometry.ts'

// Одинаковые высоты в обоих видах имеют одинаковый цвет. Возле седла
// деления расположены чаще, чтобы различались отрицательные уровни.
const stops: [number, number[]][] = [
  [minimum, [20, 25, 136]],
  [minimum / 2, [12, 88, 225]],
  [0, [0, 172, 181]],
  [1.25, [255, 202, 49]],
  [2.5, [255, 80, 43]],
  [8, [229, 24, 53]],
  [21, [133, 0, 49]],
]

function scale(section: boolean) {
  const max = upperLevel(section)
  const values = stops.filter(([z]) => z <= max)
  const last = values.length - 1
  function position(z: number) {
    let k = 0
    while (k < last - 1 && z > values[k + 1][0]) k++
    const lo = values[k][0],
      hi = values[k + 1][0]
    return (k + clamp((z - lo) / (hi - lo))) / last
  }
  const gradient =
    'linear-gradient(to right, ' + values.map(([, rgb]) => 'rgb(' + rgb.join(' ') + ')').join(', ') + ')'
  const ticks = values.filter(([z]) => z !== minimum / 2).map(([z]) => ({ z, offset: position(z) }))
  return { max, position, gradient, ticks }
}

const full = scale(false)
const detail = scale(true)
export const heightScale = (section: boolean) => (section ? detail : full)
export type HeightScale = ReturnType<typeof heightScale>

// В остальных главах шкала линейна. Одна и та же доля диапазона задаёт
// координату деления на легенде и цвет соответствующей точки сетки.
export function linearScale(low: number, high: number): HeightScale {
  const position = (z: number) => clamp((z - low) / (high - low))
  const ticks = Array.from({ length: 5 }, (_, i) => ({ z: mix(low, high, i / 4), offset: i / 4 }))
  return { position, max: high, gradient: full.gradient, ticks }
}

// Таблица для растеризации. Шкала и поверхность используют одни опорные цвета.
const bins = 4096
function interpolate(offset: number) {
  const t = offset * (stops.length - 1)
  const k = Math.min(stops.length - 2, Math.floor(t))
  return stops[k][1].map((c, j) => mix(c, stops[k + 1][1][j], t - k))
}
const colors = Array.from({ length: bins + 1 }, (_, i) =>
  interpolate(full.position(mix(minimum, full.max, i / bins))),
)
const linear = Array.from({ length: bins + 1 }, (_, i) => interpolate(i / bins))
export function linearColor(offset: number) {
  return linear[Math.round(bins * clamp(offset))]
}
export function heightColor(z: number) {
  return colors[Math.round(bins * clamp((z - minimum) / (full.max - minimum)))]
}
