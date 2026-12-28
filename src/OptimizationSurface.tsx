import { useMemo, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { fmt, Range } from './Controls'
import { usePointCalculator } from './PointCalculator'
import { Surface, tracks } from './Surface'
import { objective, paths } from './math/search.ts'
import { contoursAt } from './surface/geometry.ts'
import { heightScale } from './surface/height.ts'
import { heightTrack } from './surface/heightTrack.ts'
import s from './OptimizationSurface.module.css'

const cut = { label: 'Высота сечения', min: -1.25, max: 1.25, step: 0.05 }
const cutTrack = heightTrack(heightScale(true), cut, (level) => level)

// В галерее и в расчёте шкала и кнопки управляют одной траекторией.
export function useSearchPath(initial?: number) {
  const [results] = useState(paths)
  const [chosen, select] = useState(initial ?? 2)
  const [step, advance] = useState(initial === undefined ? results[chosen].path.length - 1 : 0)
  const [playing, play] = useState(false)
  function setStep(next: number) {
    play(false)
    advance(next)
  }
  function choose(i: number) {
    select(i)
    setStep(0)
  }
  const steps = { step, max: results[chosen].path.length - 1, set: advance, playback: { playing, play } }
  return { surface: { results, chosen, step, setStep, pause: () => play(false) }, choose, steps }
}

export function OptimizationSurface({
  results,
  chosen,
  step,
  setStep,
  pause,
  gallery,
  onSectionChange,
}: ReturnType<typeof useSearchPath>['surface'] & {
  gallery?: boolean
  onSectionChange?: (active: boolean) => void
}) {
  const [section, setSection] = useState(false)
  const { editor, marker, description } = usePointCalculator(gallery ? 'search' : undefined, section)
  const [level, setLevel] = useState(-0.5)
  const path = results[chosen].path
  const pathTrack = useMemo(
    () =>
      heightTrack(heightScale(false), { label: 'Шаг', min: 0, max: path.length - 1, step: 1 }, (i) =>
        objective(path[i]),
      ),
    [path],
  )
  const contour =
    level < 0
      ? 'Две замкнутые линии'
      : level > 0
        ? 'Одна замкнутая линия'
        : 'Линии пересекаются в седловой точке'

  return (
    <div className={s.wrap}>
      {editor}
      <Surface
        scene={{
          kind: 'search',
          results,
          chosen,
          step,
          section,
          level,
          marker: marker && [...marker, objective(marker)],
        }}
        description={
          (section
            ? `Сечение поверхности на высоте ${fmt(level)}. ${contour}.`
            : `Поверхность с двумя минимумами и седловой точкой. ${results[chosen].name}, шаг ${step}.`) +
          (description ?? '')
        }
        controls={
          <Button
            aria-pressed={section}
            onClick={() => {
              pause()
              setSection(!section)
              onSectionChange?.(!section)
            }}
          >
            Сечение
          </Button>
        }
        label="Высота z"
        track={section ? cutTrack : pathTrack}
        z={section ? level : objective(path[step])}
        value={section ? level : step}
        set={section ? setLevel : setStep}
      />
      {section ? (
        <>
          <div className={s.section}>
            <Range {...cut} value={level} set={setLevel} />
            <span role="status">{contour}</span>
          </div>
          {gallery && (
            <div className={s.cross}>
              <svg
                viewBox="-124 -108 248 216"
                role="img"
                aria-label={'Линии уровня на плоскости. ' + contour}
              >
                <path d="M-112 0H112M0 -100V100" stroke="#99adbf" fill="none" />
                <text x="114" y="12">
                  x
                </text>
                <text x="6" y="-94">
                  y
                </text>
                {contoursAt(level).map((curve, i) => (
                  <polyline
                    key={i}
                    points={curve.map(([x, y]) => [x * 30, -y * 30].join(',')).join(' ')}
                    stroke={i === 0 ? '#2664af' : '#168272'}
                    strokeWidth="2.2"
                    fill="none"
                  />
                ))}
                <circle r="3.5" fill="#b84a28" />
              </svg>
              <div>
                <strong>Линия уровня на плоскости</strong>
                <div className={s.controls}>
                  {[-0.5, 0, 0.5].map((v) => (
                    <Button key={v} aria-pressed={level === v} onClick={() => setLevel(v)}>
                      z = {fmt(v)}
                    </Button>
                  ))}
                </div>
                <p>
                  {level < 0
                    ? 'У каждого минимума свой замкнутый контур.'
                    : level === 0
                      ? 'Оба контура проходят через седло (0; 0).'
                      : 'Один контур охватывает оба минимума.'}{' '}
                  Точка в начале координат отмечает положение седла.
                </p>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className={s.legend}>
          {results.map(({ name }, i) => (
            <span key={name} aria-current={i === chosen}>
              <svg width="22" height="8" aria-hidden="true">
                <path
                  d="M2 4H20"
                  stroke={tracks[i]}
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
