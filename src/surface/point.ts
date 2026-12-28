import type { Point } from '../math/common.ts'
import { objective } from '../math/search.ts'
import { studies, type GraphKey } from './catalog.ts'
import { onSearchSurface } from './geometry.ts'

// При копировании из конспекта сохраняются типографский минус, π и дроби.
export function coordinate(text: string) {
  const input = text.trim().replace('−', '-').replace(',', '.').replace(/pi/i, 'π')
  const parts = /^([+-]?)(\d+(?:\.\d*)?|\.\d+)?(π)?(?:\/(\d+(?:\.\d*)?|\.\d+))?$/.exec(input)
  if (!parts || (!parts[2] && !parts[3])) return null
  const value = (Number(parts[2] ?? 1) * (parts[3] ? Math.PI : 1)) / Number(parts[4] ?? 1)
  return Number.isFinite(value) ? (parts[1] === '-' ? -value : value) : null
}

export function isNorm(id: GraphKey) {
  return id === 'length' || id === 'sum' || id === 'max'
}

export function calculatePoint(id: GraphKey, xy: Point, section = false) {
  const [x, y] = xy
  const study = id === 'search' ? null : studies[id]
  const visible = study
    ? x >= study.x[0] && x <= study.x[1] && y >= study.y[0] && y <= study.y[1]
    : onSearchSurface(xy, section)
  // Для норм и многочлена область определения шире показанного фрагмента.
  if (!visible && study && !isNorm(id)) return null
  const value = study ? study.evaluate(x, y) : objective(xy)
  if (!Number.isFinite(value)) return null
  let note = ''
  if (!visible) note = 'Точка за пределами графика.'
  else if (id === 'production' && (2 * x + y > 8 || x + 2 * y > 10))
    note = 'План превышает запас ресурсов.'
  else if (id === 'utility' && 2 * x + 4 * y > 120) note = 'Стоимость превышает бюджет.'
  else if (id === 'utility' && 2 * x + 4 * y < 120) note = 'Бюджет израсходован не полностью.'
  return { xy, value, visible, note }
}
