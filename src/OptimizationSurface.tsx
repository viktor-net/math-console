import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { fmt, Range } from './Controls'
import { palette } from './Plot'
import type { paths } from './math/search.ts'
import { createSurface } from './surface3d'
import s from './OptimizationSurface.module.css'

type Props = {
  results: ReturnType<typeof paths>
  chosen: number
  step: number
}

const reducedMotion = '(prefers-reduced-motion: reduce)'

export function OptimizationSurface({ results, chosen, step }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const viewer = useRef<ReturnType<typeof createSurface> | null>(null)
  const [section, setSection] = useState(false)
  const [level, setLevel] = useState(-0.5)
  const [top, setTop] = useState(false)
  const [animated, setAnimated] = useState(() => !window.matchMedia(reducedMotion).matches)
  const animationLabel = animated ? 'Остановить перелив цвета' : 'Включить перелив цвета'
  const contour =
    level < 0
      ? 'Две замкнутые линии'
      : level > 0
        ? 'Одна замкнутая линия'
        : 'Линии пересекаются в седловой точке'

  useEffect(() => {
    const preference = window.matchMedia(reducedMotion)
    const change = () => setAnimated(!preference.matches)
    preference.addEventListener('change', change)
    return () => preference.removeEventListener('change', change)
  }, [])

  // При смене метода и шага сохраняем выбранный ракурс.
  useLayoutEffect(() => {
    const options = { results, chosen, step, section, level, top, animated }
    if (viewer.current) viewer.current.update(options)
    else viewer.current = createSurface(canvas.current!, options)
  }, [results, chosen, step, section, level, top, animated])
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
          <Button aria-pressed={section} onClick={() => setSection(!section)}>
            Сечение
          </Button>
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
            {animated ? <Pause /> : <Play />}
          </Button>
          <Button
            title="Исходный ракурс"
            aria-label="Исходный ракурс"
            onClick={() => {
              setTop(false)
              viewer.current?.resetView()
            }}
          >
            <RotateCcw />
          </Button>
        </div>
      </div>
      <canvas
        ref={canvas}
        className={s.canvas}
        tabIndex={0}
        role="img"
        onKeyDown={(event) => {
          if (event.key === 'Home') setTop(false)
        }}
        aria-label={
          section
            ? `Сечение поверхности на высоте ${fmt(level)}. ${contour}.`
            : `Поверхность с двумя минимумами и седловой точкой. ${results[chosen].name}, шаг ${step}.`
        }
        aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"
        aria-description="Стрелки поворачивают поверхность. Клавиша Home возвращает исходный ракурс."
      />
      {section ? (
        <div className={s.section}>
          <Range
            label="Высота сечения"
            min={-1.25}
            max={1.25}
            step={0.05}
            value={level}
            set={setLevel}
          />
          <span role="status">{contour}</span>
        </div>
      ) : (
        <div className={s.legend}>
          {results.map(({ name }, i) => (
            <span key={name} aria-current={i === chosen}>
              <svg width="22" height="8" aria-hidden="true">
                <path
                  d="M2 4H20"
                  stroke={palette[[0, 2, 3][i]]}
                  strokeWidth={i === chosen ? 3 : 2}
                  strokeDasharray={i === 0 ? '4 3' : undefined}
                  strokeLinecap="round"
                />
              </svg>
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
