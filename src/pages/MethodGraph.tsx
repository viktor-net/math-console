import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { fmt } from '../Controls'
import { grid, type Point } from '../math/common.ts'
import s from './MethodGraph.module.css'

export type Trace = { label: string; points: Point[]; dashed?: boolean }
export type Mark = { label: string; point: Point; color: string }
type Props = {
  label: string
  bounds: Point
  fn: (x: number) => number
  name: string
  keep?: Point
  traces?: Trace[]
  marks: Mark[]
}

export const colors = {
  current: '#7052ac',
  next: '#c65c13',
  reused: '#097862',
  fixed: '#455c72',
}

// В каталоге ширину ограничивает список глав даже на большом экране.
export function MethodPanel({ children }: { children: ReactNode }) {
  return <div className={s.compact}>{children}</div>
}

// Подписи должны различаться и на последних шагах, когда отрезок уже короче 10⁻⁵.
function tick(value: number, span: number) {
  const decimals = Math.max(2, 1 + Math.ceil(-Math.log10(span)))
  return fmt(value, Math.min(12, decimals))
}

export function MethodGraph({ label, bounds, fn, name, keep, traces = [], marks }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, resize] = useState(500)
  const clip = useId().replaceAll(':', '')
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => resize(Math.floor(entry.contentRect.width)))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  const [a, b] = bounds
  const points = grid(a, b, 240).map((x): Point => [x, fn(x)])
  const values = [...points.map(([, y]) => y), ...marks.map(({ point }) => point[1])]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const w = Math.max(width, 205)
  const h = w < 400 ? 230 : 274
  const ticks = grid(min, max, 4)
  const left = Math.max(40, ...ticks.map((v) => tick(v, span).length * 7 + 10))
  const right = w - 12
  const top = 16
  const bottom = h - 36
  const X = (x: number) => left + ((x - a) * (right - left)) / (b - a)
  const Y = (y: number) => bottom - ((y - min) * (bottom - top)) / span
  const path = (pts: Point[]) => pts.map(([x, y]) => X(x).toFixed(2) + ',' + Y(y).toFixed(2)).join(' ')
  const step = Math.max(60, (Math.max(2, 1 + Math.ceil(-Math.log10(b - a))) + 3) * 11)
  const xTicks = grid(a, b, Math.max(1, Math.min(5, Math.floor((right - left) / step))))
  return (
    <div className={s.graph} ref={box}>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
        <defs>
          <clipPath id={clip}>
            <rect x={left - 1} width={right - left + 2} y={top - 8} height={bottom - top + 16} />
          </clipPath>
        </defs>
        {keep && (
          <rect
            x={X(keep[0])}
            y={top - 8}
            width={X(keep[1]) - X(keep[0])}
            height={bottom - top + 16}
            fill={colors.reused}
            opacity=".1"
          />
        )}
        {ticks.map((v, i) => (
          <g key={i}>
            <path d={`M${left} ${Y(v)}H${right}`} stroke="#dfe6ee" />
            <text x={left - 8} y={Y(v) + 4} textAnchor="end">
              {tick(v, span)}
            </text>
          </g>
        ))}
        {xTicks.map((x, i) => (
          <g key={i}>
            <path d={`M${X(x)} ${top - 8}V${bottom + 8}`} stroke="#dfe6ee" />
            <text x={X(x)} y={bottom + 28} textAnchor={i === xTicks.length - 1 ? 'end' : 'middle'}>
              {tick(x, b - a)}
            </text>
          </g>
        ))}
        {min <= 0 && max >= 0 && (
          <path d={`M${left} ${Y(0)}H${right}`} stroke="#8193a6" strokeWidth="1.5" />
        )}
        <g clipPath={`url(#${clip})`}>
          <polyline points={path(points)} stroke="var(--blue-deep)" strokeWidth="3" />
          {traces.map((line, i) => (
            <polyline
              key={i}
              points={path(line.points)}
              stroke={line.dashed ? colors.fixed : colors.next}
              strokeWidth="2"
              strokeDasharray={line.dashed ? '5 4' : '8 3'}
            />
          ))}
        </g>
        {marks.map(({ point: [x, y], color, label }, i) => (
          <g key={i}>
            <path d={`M${X(x)} ${Y(y)}V${bottom + 8}`} stroke={color} strokeDasharray="3 4" />
            <circle cx={X(x)} cy={Y(y)} r="5" stroke="white" strokeWidth="1.5" fill={color}>
              <title>
                {label} · ({fmt(x, 10)}; {fmt(y, 10)})
              </title>
            </circle>
          </g>
        ))}
      </svg>
      <div className={s.legend}>
        <span>
          <i style={{ background: 'var(--blue-deep)' }} />
          {name}
        </span>
        {traces.map(({ label, dashed }, i) => (
          <span key={i}>
            <i style={{ background: dashed ? colors.fixed : colors.next }} />
            {label}
          </span>
        ))}
        {marks.map(({ color, label }, i) => (
          <span key={i}>
            <i className={s.dot} style={{ background: color }} />
            {label}
          </span>
        ))}
        {keep && (
          <span>
            <i className={s.band} />
            Новый отрезок
          </span>
        )}
      </div>
    </div>
  )
}
