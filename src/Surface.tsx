import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Minus, Move, Pause, Play, Plus, RotateCcw } from 'lucide-react'
import { fmt } from './Controls'
import { palette } from './Plot'
import type { HeightTrack } from './surface/heightTrack.ts'
import type { SurfaceScene } from './surface/layers.ts'
import { createSurface } from './surface3d'
import s from './OptimizationSurface.module.css'

const reducedMotion = '(prefers-reduced-motion: reduce)'
const minZoom = 50
const maxZoom = 200
export const tracks = [palette[0], palette[2], palette[3]]
const colors = { '--hooke': tracks[0], '--descent': tracks[1], '--newton': tracks[2] } as CSSProperties

type LegendProps = {
  track: HeightTrack
  value: number
  set: (value: number) => void
  label: string
  z: number
}

type Props = LegendProps & {
  scene: SurfaceScene
  description: string
  controls?: ReactNode
}

function HeightLegend({ track, label, z, value, set }: LegendProps) {
  const { gradient, position, ticks } = track.scale
  const reading = label + ' = ' + fmt(Math.abs(z) < 1e-10 ? 0 : z, 4)
  const parameter = track.label + ' = ' + fmt(value)
  // При возврате от экстремума сохраняем ту же ветвь до конца жеста.
  const start = useRef<number | null>(null)
  function release() {
    start.current = null
  }
  return (
    <div className={s.height}>
      <span>{label}</span>
      <div className={s.scale}>
        <div className={s.bar} style={{ background: gradient }}>
          {!track.fixed && (
            <span
              className={s.available}
              style={{ left: track.low * 100 + '%', right: (1 - track.high) * 100 + '%' }}
            />
          )}
          <span className={s.marker} style={{ left: position(z) * 100 + '%' }} />
          {track.fixed && (
            <span className={s.knob} style={{ left: track.position(value) * 100 + '%' }} />
          )}
          <input
            type="range"
            min={0}
            max={1}
            step="any"
            value={track.position(value)}
            aria-label={'Цветовая шкала «' + label + '»'}
            aria-valuetext={reading + ', ' + parameter}
            title={track.fixed ? parameter : reading + ' · ' + parameter}
            onPointerDown={(e) => {
              // Остановить воспроизведение даже при захвате самой метки.
              if (e.button !== 0) return
              start.current = value
              set(value)
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onBlur={release}
            onChange={(e) => set(track.select(e.currentTarget.valueAsNumber, start.current ?? value))}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') set(track.nudge(value, -1))
              else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') set(track.nudge(value, 1))
              else return
              e.preventDefault()
            }}
          />
        </div>
        {ticks.map(({ z: value, offset }) => (
          <span key={value} className={s.tick} style={{ left: offset * 100 + '%' }}>
            {fmt(value)}
          </span>
        ))}
      </div>
      {track.fixed && (
        <span className={s.fixed}>
          Высота точки постоянна ({reading}). Круглый ползунок меняет параметр «{track.label}».
        </span>
      )}
    </div>
  )
}

export function Surface({ scene, description, controls, ...legend }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<ReturnType<typeof createSurface> | null>(null)
  const [top, setTop] = useState(false)
  const [percent, setPercent] = useState(100)
  const [pan, setPan] = useState(false)
  function zoomTo(value: number) {
    setPercent(Math.max(minZoom, Math.min(maxZoom, value)))
    if (value <= 100) setPan(false)
  }
  function reset() {
    setTop(false)
    zoomTo(100)
    viewer.current?.resetView()
  }
  const [animated, setAnimated] = useState(() => !window.matchMedia(reducedMotion).matches)
  const animationLabel = animated ? 'Остановить перелив цвета' : 'Включить перелив цвета'
  useEffect(() => {
    const preference = window.matchMedia(reducedMotion)
    const change = () => setAnimated(!preference.matches)
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])

  // При смене метода и шага сохраняем выбранный ракурс.
  useLayoutEffect(() => {
    const options = { ...scene, top, animated, zoom: percent / 100, pan }
    if (viewer.current) viewer.current.update(options)
    else viewer.current = createSurface(canvas.current!, options)
  }, [scene, top, animated, percent, pan])
  useLayoutEffect(() => {
    return () => {
      viewer.current?.destroy()
      viewer.current = null
    }
  }, [])

  return (
    <div className={s.wrap}>
      <div className={s.controls} role="group" aria-label="Вид поверхности">
        <div>
          {controls}
          <Button aria-pressed={top} onClick={() => setTop(!top)}>
            Вид сверху
          </Button>
        </div>
        <div>
          <Button
            title={animationLabel}
            aria-label={animationLabel}
            onClick={() => setAnimated(!animated)}
          >
            {animated ? <Pause /> : <Play />} Перелив
          </Button>
          <Button title="Исходный ракурс" aria-label="Исходный ракурс" onClick={reset}>
            <RotateCcw />
          </Button>
        </div>
      </div>
      <div className={s.plot}>
        <div className={s.zoom} role="group" aria-label="Масштаб и перемещение">
          <Button
            aria-label="Приблизить"
            title="Приблизить"
            disabled={percent === maxZoom}
            onClick={() => zoomTo(percent + 10)}
          >
            <Plus />
          </Button>
          <div className={s.gauge}>
            <input
              type="range"
              aria-label="Масштаб графика"
              aria-orientation="vertical"
              aria-valuetext={percent + ' %'}
              min={minZoom}
              max={maxZoom}
              step={1}
              value={percent}
              onChange={(event) => zoomTo(event.currentTarget.valueAsNumber)}
            />
          </div>
          <Button
            aria-label="Отдалить"
            title="Отдалить"
            disabled={percent === minZoom}
            onClick={() => zoomTo(percent - 10)}
          >
            <Minus />
          </Button>
          <Button
            className={s.percent}
            aria-label="Вернуть масштаб 100 %"
            title="Вернуть масштаб 100 %"
            onClick={() => zoomTo(100)}
          >
            {percent}%
          </Button>
          {percent > 100 && (
            <Button
              aria-pressed={pan}
              aria-label="Перемещать график"
              title="Перемещать график · Shift и перетаскивание"
              onClick={() => setPan(!pan)}
            >
              <Move />
            </Button>
          )}
        </div>
        <canvas
          ref={canvas}
          style={colors}
          className={s.canvas}
          data-pan={pan}
          tabIndex={0}
          role="img"
          onKeyDown={(event) => {
            if (event.key === 'Home') {
              setTop(false)
              zoomTo(100)
            }
          }}
          aria-label={description}
          aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"
          aria-description={
            (pan ? 'Стрелки перемещают график. ' : 'Стрелки поворачивают поверхность. ') +
            'Клавиша Home возвращает исходный ракурс и масштаб.'
          }
        />
      </div>
      <HeightLegend {...legend} />
    </div>
  )
}
