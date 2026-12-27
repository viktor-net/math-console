import { clamp, minimum, mix, upperLevel } from './geometry.ts'

// Одинаковые высоты в обоих видах имеют одинаковый цвет. Возле седла
// деления расположены чаще, чтобы различались отрицательные уровни.
const stops: [number, number[]][] = [
  [minimum, [20, 25, 136]],
  [-0.6, [12, 88, 225]],
  [0, [0, 172, 181]],
  [1.25, [255, 202, 49]],
  [2.5, [255, 90, 43]],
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
  const ticks = values.filter(([z]) => z !== -0.6).map(([z]) => ({ z, offset: position(z) }))
  return { max, position, gradient, ticks }
}

const full = scale(false)
const detail = scale(true)
export const heightScale = (section: boolean) => (section ? detail : full)

// Таблица для растеризации. Шкала и поверхность используют одни опорные цвета.
const bins = 4096
const colors = Array.from({ length: bins + 1 }, (_, i) => {
  const t = full.position(mix(minimum, full.max, i / bins)) * (stops.length - 1)
  const k = Math.min(stops.length - 2, Math.floor(t))
  return stops[k][1].map((c, j) => mix(c, stops[k + 1][1][j], t - k))
})
export function heightColor(z: number) {
  return colors[Math.round(bins * clamp((z - minimum) / (full.max - minimum)))]
}
