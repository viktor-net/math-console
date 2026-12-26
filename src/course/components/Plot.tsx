import styles from './Plot.module.css'

export type Series = {
  name: string
  color: string
  points: [number, number][]
  dots?: boolean
}

export type Bar = { x0: number; x1: number; y: number; label?: string }

type Props = {
  title?: string
  xLabel?: string
  yLabel?: string
  series?: Series[]
  bars?: Bar[]
  barColor?: string
  xTicks?: number[]
  yTicks?: number[]
  xRange?: [number, number]
  yRange?: [number, number]
  width?: number
  height?: number
}

const PAD = { l: 52, r: 18, t: 18, b: 42 }

function niceTicks(min: number, max: number, count = 5) {
  const span = max - min || 1
  const step0 = span / count
  const mag = Math.pow(10, Math.floor(Math.log10(step0)))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => span / s <= count) ?? mag * 10
  const out: number[] = []
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(+v.toFixed(10))
  return out
}

const fmt = (v: number) => (Math.abs(v) >= 1000 || Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, ''))

export function Plot({
  title,
  xLabel,
  yLabel,
  series = [],
  bars = [],
  barColor = 'var(--accent)',
  xTicks,
  yTicks,
  xRange,
  yRange,
  width = 640,
  height = 300,
}: Props) {
  const xs = [...series.flatMap((s) => s.points.map((p) => p[0])), ...bars.flatMap((b) => [b.x0, b.x1])]
  const ys = [...series.flatMap((s) => s.points.map((p) => p[1])), ...bars.map((b) => b.y), 0]
  const [x0, x1] = xRange ?? [Math.min(...xs), Math.max(...xs)]
  const [y0, y1] = yRange ?? [Math.min(...ys), Math.max(...ys) * 1.1]
  const W = width - PAD.l - PAD.r
  const H = height - PAD.t - PAD.b
  const sx = (x: number) => PAD.l + ((x - x0) / (x1 - x0 || 1)) * W
  const sy = (y: number) => PAD.t + H - ((y - y0) / (y1 - y0 || 1)) * H
  const xt = xTicks ?? niceTicks(x0, x1, 8)
  const yt = yTicks ?? niceTicks(y0, y1, 5)

  return (
    <figure className={styles.figure}>
      {title && <figcaption className={styles.caption}>{title}</figcaption>}
      <svg viewBox={`0 0 ${width} ${height}`} className={styles.svg} role="img">
        {yt.map((v) => (
          <g key={`y${v}`}>
            <line x1={PAD.l} x2={width - PAD.r} y1={sy(v)} y2={sy(v)} className={styles.grid} />
            <text x={PAD.l - 8} y={sy(v) + 4} className={styles.tickY}>
              {fmt(v)}
            </text>
          </g>
        ))}
        {xt.map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} x2={sx(v)} y1={PAD.t + H} y2={PAD.t + H + 5} className={styles.axis} />
            <text x={sx(v)} y={PAD.t + H + 18} className={styles.tickX}>
              {fmt(v)}
            </text>
          </g>
        ))}
        {bars.map((b, i) => (
          <g key={`b${i}`}>
            <rect
              x={sx(b.x0)}
              y={sy(b.y)}
              width={sx(b.x1) - sx(b.x0)}
              height={sy(y0) - sy(b.y)}
              fill={barColor}
              className={styles.bar}
            />
            {b.label && (
              <text x={(sx(b.x0) + sx(b.x1)) / 2} y={sy(b.y) - 6} className={styles.barLabel}>
                {b.label}
              </text>
            )}
          </g>
        ))}
        {series.map((s) => (
          <g key={s.name}>
            <polyline
              points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
              fill="none"
              stroke={s.color}
              strokeWidth={2.2}
              strokeLinejoin="round"
            />
            {s.dots &&
              s.points.map(([x, y], i) => <circle key={i} cx={sx(x)} cy={sy(y)} r={3.6} fill={s.color} />)}
          </g>
        ))}
        <line x1={PAD.l} x2={width - PAD.r} y1={PAD.t + H} y2={PAD.t + H} className={styles.axis} />
        <line x1={PAD.l} x2={PAD.l} y1={PAD.t} y2={PAD.t + H} className={styles.axis} />
        {xLabel && (
          <text x={width - PAD.r} y={height - 6} className={styles.axisLabelX}>
            {xLabel}
          </text>
        )}
        {yLabel && (
          <text x={8} y={PAD.t + 4} className={styles.axisLabelY}>
            {yLabel}
          </text>
        )}
      </svg>
      {series.length > 1 && (
        <div className={styles.legend}>
          {series.map((s) => (
            <span key={s.name} className={styles.legendItem}>
              <i style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </figure>
  )
}
