import { useMemo, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { fmt, Range } from './Controls'
import { Surface, tracks } from './Surface'
import { objective, paths } from './math/search.ts'
import { heightScale } from './surface/height.ts'
import { heightTrack } from './surface/heightTrack.ts'
import s from './OptimizationSurface.module.css'

const cut = { label: 'Высота сечения', min: -1.25, max: 1.25, step: 0.05 }
const cutTrack = heightTrack(heightScale(true), cut, (level) => level)

// В галерее и в расчёте шкала и кнопки управляют одной траекторией.
export function useSearchPath() {
  const [results] = useState(paths)
  const [chosen, select] = useState(2)
  const [step, advance] = useState(results[2].path.length - 1)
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
}: ReturnType<typeof useSearchPath>['surface']) {
  const [section, setSection] = useState(false)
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
      <Surface
        scene={{ kind: 'search', results, chosen, step, section, level }}
        description={
          section
            ? `Сечение поверхности на высоте ${fmt(level)}. ${contour}.`
            : `Поверхность с двумя минимумами и седловой точкой. ${results[chosen].name}, шаг ${step}.`
        }
        controls={
          <Button
            aria-pressed={section}
            onClick={() => {
              pause()
              setSection(!section)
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
        <div className={s.section}>
          <Range {...cut} value={level} set={setLevel} />
          <span role="status">{contour}</span>
        </div>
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
