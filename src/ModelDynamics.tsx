import { useEffect, useId, useMemo, useState, type PointerEvent, type ReactNode } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { fmt, Range } from './Controls'
import { grid } from './math/common.ts'
import { predator } from './math/populations.ts'
import { bookMode } from './print/bookMode'
import { populationCycle, populationsAt } from './surface/dynamics.ts'
import { linearColor } from './surface/height.ts'
import { heat, temperature } from './surface/lectures.ts'
import s from './ModelDynamics.module.css'

const xs = grid(0, Math.PI, 100)
const percent = (part: number) => 100 * part + '%'
const labels = (max: number) => grid(0, max, 4).map((v) => fmt(v, max >= 100 ? 0 : 1))

function Axes({
  label,
  x,
  y,
  children,
  seek,
}: {
  label: string
  x: string[]
  y: string[]
  children: ReactNode
  seek?: (fraction: number) => void
}) {
  function scrub(e: PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    seek?.(Math.max(0, Math.min(1, (e.clientX - box.left) / box.width)))
  }
  return (
    <div className={s.plot}>
      <svg
        role="img"
        aria-label={label}
        className={seek ? s.interactive : undefined}
        onPointerDown={(e) => {
          if (!seek || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          scrub(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) scrub(e)
        }}
      >
        {x.map((value, i) => {
          const pos = percent(i / (x.length - 1))
          return (
            <g key={i}>
              <line x1={pos} x2={pos} y2="100%" className={i ? s.grid : s.axis} />
              <text x={pos} y="100%" dy="17" textAnchor="middle">
                {value}
              </text>
            </g>
          )
        })}
        {y.map((value, i) => {
          const pos = percent(1 - i / (y.length - 1))
          return (
            <g key={i}>
              <line x2="100%" y1={pos} y2={pos} className={i ? s.grid : s.axis} />
              <text x="-8" y={pos} dy="4" textAnchor="end">
                {value}
              </text>
            </g>
          )
        })}
        {children}
      </svg>
    </div>
  )
}

function line(rows: number[][], x: number, xMax: number, y: number, yMax: number) {
  return rows
    .map((row) => ((1000 * row[x]) / xMax).toFixed(2) + ',' + (1000 * (1 - row[y] / yMax)).toFixed(2))
    .join(' ')
}

function Dot({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <circle cx={percent(x)} cy={percent(1 - y)} r="5" stroke="white" strokeWidth="1.75" fill={color} />
  )
}

const initial = line(
  xs.map((x) => [x, Math.sin(x)]),
  0,
  Math.PI,
  1,
  heat.z[1],
)

export function HeatProfile({ time }: { time: number }) {
  const rod = useId()
  const profile = xs.map((x) => [x, temperature(x, time)])
  const boundary = time ** 2,
    center = temperature(Math.PI / 2, time),
    max = heat.z[1]
  return (
    <div className={s.dynamics}>
      <div className={s.values}>
        <strong>Профиль температуры при t = {fmt(time, 2)}</strong>
        <span className={s.initial}>Начальный профиль sin x</span>
      </div>
      <div className={s.heat}>
        <Axes
          label={'Температура вдоль стержня в момент ' + fmt(time, 2)}
          x={['0', 'π/4', 'π/2', '3π/4', 'π']}
          y={['0', '1', '2', '3']}
        >
          <defs>
            <linearGradient id={rod}>
              {profile.map(
                ([x, y], i) =>
                  i % 2 === 0 && (
                    <stop
                      key={i}
                      offset={x / Math.PI}
                      stopColor={'rgb(' + linearColor(y / max).join(' ') + ')'}
                    />
                  ),
              )}
            </linearGradient>
          </defs>
          <rect y="-27" height="12" width="100%" rx="6" fill={'url(#' + rod + ')'} />
          <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
            <polyline points={initial} stroke="#8495ae" strokeDasharray="5 5" />
            <polyline points={line(profile, 0, Math.PI, 1, max)} stroke="var(--blue-deep)" />
          </svg>
          <Dot x={0} y={boundary / max} color="var(--blue-deep)" />
          <Dot x={1} y={boundary / max} color="var(--blue-deep)" />
          <Dot x={0.5} y={center / max} color="var(--blue-deep)" />
        </Axes>
      </div>
      <div className={s.values}>
        <span>
          На концах <b>y(0, t) = y(π, t) = t² = {fmt(boundary, 4)}</b>
        </span>
        <span>
          В середине <b>y(π/2, t) {time === 0 ? '= 1' : '≈ ' + fmt(center, 5)}</b>
        </span>
      </div>
    </div>
  )
}

function projections(path: number[][]) {
  const { points, end, maxN, maxC, preyPeak, predatorPeak } = populationCycle(path)
  const ceiling = (v: number) => Math.ceil((v * 1.03) / (v > 100 ? 20 : 4)) * (v > 100 ? 20 : 4)
  const n = ceiling(maxN),
    c = ceiling(maxC),
    both = Math.max(n, c)
  return {
    end,
    n,
    c,
    both,
    preyPeak,
    predatorPeak,
    prey: line(points, 0, end, 1, both),
    predators: line(points, 0, end, 2, both),
    orbit: line(points, 1, n, 2, c),
  }
}

export function PredatorDynamics({ path }: { path?: number[][] }) {
  const rows = useMemo(() => path ?? predator(1.5, 0.2).path, [path])
  const p = useMemo(() => projections(rows), [rows])
  const [time, setTime] = useState(0)
  const [playing, play] = useState(false)
  const t = Math.min(time, p.end)
  const [n, c] = populationsAt(rows, t)
  function select(next: number) {
    play(false)
    setTime(next)
  }
  useEffect(() => select(0), [rows])
  useEffect(() => {
    if (!playing) return
    const start = performance.now()
    const from = t >= p.end ? 0 : t
    let token = 0
    function advance(now: number) {
      const next = from + (p.end * Math.max(0, now - start)) / 18000
      setTime(Math.min(next, p.end))
      if (next >= p.end) play(false)
      else token = requestAnimationFrame(advance)
    }
    token = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(token)
  }, [playing, p])
  const x = t / p.end
  return (
    <div className={s.dynamics}>
      <output className={s.readings} aria-live={playing ? 'off' : 'polite'}>
        <span className={s.prey}>
          Жертвы <b>N ≈ {fmt(n, 3)}</b>
        </span>
        <span className={s.predators}>
          Хищники <b>C ≈ {fmt(c, 3)}</b>
        </span>
        <span className={s.printTime}>
          Время <b>t = {fmt(t, 4)}</b>
        </span>
      </output>
      <div className={s.pair}>
        <div>
          <strong>Численность N(t) и C(t)</strong>
          <Axes
            x={labels(p.end)}
            y={labels(p.both)}
            label="Численность жертв и хищников в зависимости от времени"
            seek={bookMode ? undefined : (k) => select(p.end * k)}
          >
            <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
              <polyline points={p.prey} stroke="var(--blue-deep)" />
              <polyline points={p.predators} stroke="var(--predator)" />
            </svg>
            <line x1={percent(x)} x2={percent(x)} y2="100%" className={s.cursor} />
            <Dot x={x} y={n / p.both} color="var(--blue-deep)" />
            <Dot x={x} y={c / p.both} color="var(--predator)" />
          </Axes>
        </div>
        <div>
          <strong>Фазовая траектория (N, C)</strong>
          <Axes
            x={labels(p.n)}
            y={labels(p.c)}
            label="Численность жертв N по горизонтали и хищников C по вертикали"
          >
            <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
              <polyline points={p.orbit} stroke="#258277" />
            </svg>
            <line
              x1={percent(n / p.n)}
              x2={percent(n / p.n)}
              y1={percent(1 - c / p.c)}
              y2="100%"
              className={s.cursor}
            />
            <line
              x2={percent(n / p.n)}
              y1={percent(1 - c / p.c)}
              y2={percent(1 - c / p.c)}
              className={s.cursor}
            />
            <Dot x={n / p.n} y={c / p.c} color="#176659" />
          </Axes>
        </div>
      </div>
      {!bookMode && (
        <div className={s.controls}>
          <Range label="Время t" min={0} max={p.end} step={p.end / 10000} value={t} set={select} />
          <Button
            aria-label={playing ? 'Пауза' : 'Пуск'}
            title={playing ? 'Пауза' : 'Пуск'}
            onClick={() => play(!playing)}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button aria-label="В начало" title="В начало" onClick={() => select(0)}>
            <RotateCcw />
          </Button>
          <div className={s.peaks}>
            <Button onClick={() => select(p.preyPeak)}>Максимум N</Button>
            <Button onClick={() => select(p.predatorPeak)}>Максимум C</Button>
          </div>
        </div>
      )}
      <div className={s.note}>
        По расчёту численность жертв достигает максимума при t ≈ {fmt(p.preyPeak, 3)}, а численность
        хищников — при t ≈ {fmt(p.predatorPeak, 3)}. Запаздывание составляет примерно{' '}
        {fmt(p.predatorPeak - p.preyPeak, 3)} единицы времени.
      </div>
    </div>
  )
}
