import { fmt, vector } from './Controls'
import { grid, type Point } from './math/common.ts'
import { studies } from './surface/catalog.ts'
import s from './PlanarModels.module.css'

type Props = { id: 'production' | 'utility' | 'constraints'; value: number }

function levelCurve(id: 'production' | 'utility', level: number): Point[] {
  if (id === 'production') {
    const a = Math.max(0, (level - 10) / 3),
      b = Math.min(4, level / 3)
    return [
      [a, (level - 3 * a) / 2],
      [b, (level - 3 * b) / 2],
    ]
  }
  if (level === 0)
    return [
      [0, 30],
      [0, 0],
      [60, 0],
    ]
  // На линии U = const имеем xy² = U³. Возле оси y нужны более частые узлы.
  const product = level ** 3,
    a = product / 900
  return grid(0, 1, 120).map((t) => {
    const x = a * (60 / a) ** t
    return [x, Math.sqrt(product / x)]
  })
}

export function PlanarModel({ id, value }: Props) {
  const study = studies[id]
  const [x, y] = study.probe(value)
  const X = (u: number) => 42 + (240 * (u - study.x[0])) / (study.x[1] - study.x[0])
  const Y = (v: number) => 166 - (144 * (v - study.y[0])) / (study.y[1] - study.y[0])
  const points = (rows: Point[]) => rows.map(([u, v]) => X(u) + ',' + Y(v)).join(' ')
  const constrained = id === 'constraints'
  const production = id === 'production'
  const ticksX = constrained ? [1.5, 2, 2.5, 17 / 6] : grid(...study.x, 4)
  const ticksY = constrained ? [-1 / 3, 0, 1 / 3, 0.5] : grid(...study.y, production ? 5 : 3)
  const level = study.evaluate(x, y)
  const boundary = study.trace!(value)
  const joint: Point = [8 / 3, 1 / 3]
  const current = vector([x, y], 4)
  return (
    <div className={s.plan}>
      <svg
        viewBox="0 0 310 192"
        role="img"
        aria-label={study.title + '. Проекция на плоскость xy. Точка ' + current}
      >
        {constrained ? (
          <>
            <polygon
              className={s.first}
              points={points([[1.5, -1 / 3], [17 / 6, -1 / 3], [17 / 6, 1 / 6], joint, [1.5, -0.25]])}
            />
            <polygon
              className={s.second}
              points={points([[1.5, -0.25], joint, [11 / 4, 0.5], [1.5, 0.5]])}
            />
            <polygon
              className={s.zero}
              points={points([joint, [17 / 6, 1 / 6], [17 / 6, 0.5], [11 / 4, 0.5]])}
            />
          </>
        ) : (
          <polygon className={s.first} points={points([[0, 0], ...boundary])} />
        )}
        {ticksX.map((u) => (
          <g key={u}>
            <line x1={X(u)} x2={X(u)} y1={22} y2={166} />
            <text x={X(u)} y={183} textAnchor="middle">
              {u === 17 / 6 ? '17/6' : fmt(u)}
            </text>
          </g>
        ))}
        {ticksY.map((v) => (
          <g key={v}>
            <line x1={42} x2={282} y1={Y(v)} y2={Y(v)} />
            <text x={36} y={Y(v) + 4} textAnchor="end">
              {v === 1 / 3 ? '1/3' : v === -1 / 3 ? '−1/3' : fmt(v)}
            </text>
          </g>
        ))}
        <text x="42" y="13" textAnchor="middle">
          y
        </text>
        <text x="295" y="170">
          x
        </text>
        {constrained ? (
          <>
            <polyline points={points([[17 / 6, 1 / 6], joint, [11 / 4, 0.5]])} className={s.edge} />
            <polyline points={points(study.reference!)} className={s.main} />
          </>
        ) : (
          <>
            <polyline points={points(boundary)} className={s.main} />
            <polyline points={points(levelCurve(id, level))} className={s.level} />
          </>
        )}
        <path d={'M42 ' + Y(y) + 'H' + X(x) + 'V166'} className={s.guides} />
        <circle cx={X(x)} cy={Y(y)} r="5.3" fill="#d3551d" stroke="white" strokeWidth="1.8" />
      </svg>
      <div className={s.legend}>
        {constrained ? (
          <>
            <span className={s.first}>z₀ = 3 − x − y</span>
            <span className={s.second}>z₀ = 5 − 2x + y</span>
            <span className={s.zero}>z₀ = 0</span>
            <span className={s.main}>Обе границы активны</span>
          </>
        ) : (
          <>
            <span className={s.first}>{production ? 'Допустимые планы' : 'Доступные наборы'}</span>
            <span className={s.main}>{production ? 'Граница области' : 'Бюджетная прямая'}</span>
            <span className={s.level}>{production ? 'Линия равного дохода' : 'Кривая безразличия'}</span>
          </>
        )}
        <span className={s.selected}>{constrained ? 'z₀ = ' + fmt(0.75 - 3 * value, 4) : current}</span>
      </div>
    </div>
  )
}
