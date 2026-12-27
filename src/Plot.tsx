import { useId, useLayoutEffect, useRef, useState } from 'react'
import { grid, type Point } from './math/common.ts'
import { fmt } from './Controls'
import s from './Plot.module.css'

export const palette = ['var(--blue-deep)', '#dd7325', '#596aca', '#c14c76', '#1884ba', '#91723d', '#746188']
export type Curve = {
  name: string
  points: Point[]
  color?: string
  dash?: boolean
  dots?: boolean
  thin?: boolean
}
export const curve = (
  name: string,
  f: (x: number) => number,
  a: number,
  b: number,
  color?: string,
): Curve => ({
  name,
  color,
  points: grid(a, b, 420).map((x) => [x, f(x)]),
})
type Props = {
  label: string
  lines: Curve[]
  domain?: Point
  limits?: Point
  band?: Point
  points?: Point[]
  marker?: Point
  caption?: string
  xLabel?: string
  yLabel?: string
  fill?: boolean
}

function extent(lines: Curve[], i: number): Point {
  let lo = Infinity,
    hi = -Infinity
  for (const l of lines)
    for (const p of l.points) {
      lo = Math.min(lo, p[i])
      hi = Math.max(hi, p[i])
    }
  const d = hi - lo < 1e-8 ? Math.max(Math.abs(hi), 1) : hi - lo
  return [lo - 0.08 * d, hi + 0.08 * d]
}
function ticks([a, b]: Point, n: number) {
  const raw = (b - a) / n,
    base = 10 ** Math.floor(Math.log10(raw))
  const step = base * ([1, 2, 2.5, 5, 10].find((v) => v * base >= raw - 1e-12) ?? 10)
  const values: number[] = []
  for (let i = Math.ceil(a / step); i * step <= b + 1e-12 && values.length < 50; i++)
    values.push(i * step)
  return values
}

export function Plot({
  label,
  lines,
  domain,
  limits,
  band,
  points = [],
  marker,
  caption,
  xLabel = 'x',
  yLabel = 'f(x)',
  fill,
}: Props) {
  const ref = useRef<HTMLDivElement>(null),
    id = useId().replaceAll(':', '')
  const [width, resize] = useState(620),
    [hover, show] = useState<number | null>(null)
  const [xmin, xmax] = domain ?? extent(lines, 0),
    [ymin, ymax] = limits ?? extent(lines, 1)
  const w = Math.max(235, width),
    h = width < 440 ? 254 : 292,
    left = w < 400 ? 44 : 56,
    right = w - 18,
    top = 16,
    bottom = h - 32
  const X = (x: number) => left + ((right - left) * (x - xmin)) / (xmax - xmin)
  const Y = (y: number) => bottom - ((bottom - top) * (y - ymin)) / (ymax - ymin)
  const coords = ([x, y]: Point) => X(x).toFixed(2) + ',' + Y(y).toFixed(2)
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) => resize(Math.floor(e.contentRect.width)))
    obs.observe(ref.current!)
    return () => obs.disconnect()
  }, [])
  const color = (i: number) => lines[i].color ?? palette[i % palette.length]
  const selected =
    hover == null || !lines[0].name
      ? null
      : lines[0].points.reduce((a, b) => (Math.abs(X(a[0]) - hover) < Math.abs(X(b[0]) - hover) ? a : b))
  const labelWidth = Math.min(152, w - 70)
  return (
    <div ref={ref} className={s.wrap}>
      <svg
        className={s.chart}
        viewBox={'0 0 ' + w + ' ' + h}
        role="img"
        aria-label={label}
        onPointerMove={(e) => {
          const x = e.clientX - e.currentTarget.getBoundingClientRect().left
          show(x < left || x > right ? null : x)
        }}
        onPointerLeave={() => show(null)}
      >
        <defs>
          <linearGradient id={id + 'fade'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color(0)} stopOpacity=".15" />
            <stop offset="100%" stopColor={color(0)} stopOpacity=".015" />
          </linearGradient>
          <clipPath id={id + 'clip'}>
            <rect x={left - 1} y={top} width={right - left + 2} height={bottom - top + 1} />
          </clipPath>
        </defs>
        {ticks([xmin, xmax], w < 400 ? 4 : 8).map((x) => (
          <g key={x}>
            <path d={'M' + X(x) + ' ' + top + 'V' + bottom} className={s.grid} />
            <text x={X(x)} y={bottom + 21} textAnchor="middle">
              {fmt(x, 4)}
            </text>
          </g>
        ))}
        {ticks([ymin, ymax], 6).map((y) => (
          <g key={y}>
            <path d={'M' + left + ' ' + Y(y) + 'H' + right} className={s.grid} />
            <text x={left - 10} y={Y(y) + 4} textAnchor="end">
              {fmt(y, 4)}
            </text>
          </g>
        ))}
        <g clipPath={'url(#' + id + 'clip)'}>
          <path
            d={'M' + left + ' ' + Y(0) + 'H' + right + ' M' + X(0) + ' ' + top + 'V' + bottom}
            stroke="#a9b8c3"
          />
          {band && (
            <rect
              x={X(band[0])}
              width={Math.max(1, X(band[1]) - X(band[0]))}
              y={top}
              height={bottom - top}
              fill="var(--accent)"
              opacity=".085"
            />
          )}
          {lines.map((line, i) => {
            const path = 'M' + line.points.map(coords).join('L')
            return (
              <g key={i}>
                {fill && i === 0 && (
                  <path
                    d={path + 'V' + bottom + 'H' + X(line.points[0][0]) + 'Z'}
                    fill={'url(#' + id + 'fade)'}
                  />
                )}
                <path
                  d={path}
                  stroke={color(i)}
                  strokeWidth={line.thin ? 1 : i === 0 ? 3 : 2.25}
                  fill="none"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeDasharray={line.dash ? '6 5' : undefined}
                />
                {line.dots &&
                  line.points.map((p, k) => (
                    <circle key={k} cx={X(p[0])} cy={Y(p[1])} r="3" fill={color(i)} />
                  ))}
              </g>
            )
          })}
          {points.map(([x, y], i) => (
            <g key={i}>
              <line x1={X(x)} x2={X(x)} y1={top} y2={bottom} stroke="#6878bd" strokeDasharray="5 5" />
              <circle cx={X(x)} cy={Y(y)} r="4" stroke="white" strokeWidth="1.5" fill="#606fc2" />
            </g>
          ))}
        </g>
        {marker && (
          <g>
            <line
              x1={X(marker[0])}
              x2={X(marker[0])}
              y1={Y(marker[1])}
              y2={bottom}
              stroke="#dc671c"
              strokeDasharray="4 4"
            />
            <circle cx={X(marker[0])} cy={Y(marker[1])} r="10" fill="#e57824" opacity=".15" />
            <circle
              cx={X(marker[0])}
              cy={Y(marker[1])}
              r="5.3"
              stroke="white"
              strokeWidth="2"
              fill="#e16b1a"
            />
            {caption && (
              <g
                transform={
                  'translate(' +
                  Math.max(left, Math.min(right - labelWidth, X(marker[0]) - labelWidth / 2)) +
                  ' ' +
                  (Y(marker[1]) < 60 ? Y(marker[1]) + 12 : Y(marker[1]) - 46) +
                  ')'
                }
              >
                <rect width={labelWidth} height="29" rx="7" fill="#fff5e9" stroke="#efc69f" />
                <text x={labelWidth / 2} y="19" textAnchor="middle" className={s.caption}>
                  {caption}
                </text>
              </g>
            )}
          </g>
        )}
        {selected && (
          <g pointerEvents="none">
            <path
              d={'M' + X(selected[0]) + ' ' + top + 'V' + bottom}
              stroke="#385062"
              strokeDasharray="4 3"
            />
            <circle cx={X(selected[0])} cy={Y(selected[1])} r="4" fill={color(0)} stroke="white" />
            <g
              transform={
                'translate(' +
                Math.max(left, Math.min(right - 145, X(selected[0]) + 9)) +
                ' ' +
                top +
                ')'
              }
            >
              <rect width="145" height="50" rx="7" fill="#193047" />
              <text x="10" y="20" className={s.tip}>
                {xLabel} = {fmt(selected[0], 5)}
              </text>
              <text x="10" y="38" className={s.tip}>
                {yLabel} = {fmt(selected[1], 5)}
              </text>
            </g>
          </g>
        )}
      </svg>
      <div className={s.key}>
        {lines.map(
          ({ name }, i) =>
            name && (
              <span key={i}>
                <svg width="18" height="8">
                  <path d="M1 4H17" stroke={color(i)} strokeWidth="3" strokeLinecap="round" />
                </svg>
                {name}
              </span>
            ),
        )}
        {!!points.length && (
          <span>
            <svg width="9" height="9">
              <circle cx="4.5" cy="4.5" r="4" fill="#606fc2" />
            </svg>
            Пробные точки
          </span>
        )}
        {marker && (
          <span>
            <svg width="9" height="9">
              <circle cx="4.5" cy="4.5" r="4" fill="#e16b1a" />
            </svg>
            {caption?.startsWith('x*') ? 'Минимум' : 'Выбранная точка'}
          </span>
        )}
      </div>
    </div>
  )
}
