import { useEffect, useMemo, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Play, Pause, RotateCcw } from 'lucide-react'
import { Choice, fmt, Range, Steps } from './Controls'
import { OptimizationSurface, useSearchPath } from './OptimizationSurface'
import { usePointCalculator } from './PointCalculator'
import { Surface } from './Surface'
import { HeatProfile } from './ModelDynamics'
import { PlanarModel } from './PlanarModels'
import { NormsPlane } from './NormsPlane'
import { makeField } from './surface/field.ts'
import { studies, type StudyKey } from './surface/catalog.ts'
import { isNorm } from './surface/point.ts'
import { objective } from './math/search.ts'
import s from './StudyFigure.module.css'

export function SearchFigure({ initial }: { initial?: number }) {
  const { surface, choose, steps } = useSearchPath(initial)
  const [cut, setCut] = useState(false)
  const { path, name } = surface.results[surface.chosen]
  const [x, y] = path[surface.step]
  return (
    <>
      <OptimizationSurface {...surface} gallery onSectionChange={setCut} />
      {!cut && (
        <>
          <div className={s.method}>
            <Choice
              label="Метод"
              items={surface.results.map((r) => r.name)}
              index={surface.chosen}
              set={choose}
            />
            <Steps {...steps} />
          </div>
          <p className={s.note}>
            {name}. На шаге {surface.step} получена точка ({fmt(x, 5)}; {fmt(y, 5)}), значение функции{' '}
            {fmt(objective([x, y]), 6)}. Из точки (−1; 3) метод Ньютона приходит в левый минимум, два
            других метода приходят в правый.
          </p>
        </>
      )}
    </>
  )
}

export function StudyFigure({ id }: { id: StudyKey }) {
  const study = studies[id]
  const calculator = usePointCalculator(id)
  const { title, axes, control } = study
  const { label, min, max, step, initial } = control
  const [p, setP] = useState<{ label: string; value: number } | null>(null)
  const [playing, play] = useState(false)
  const value = p?.label === label ? Math.min(max, Math.max(min, p.value)) : initial
  const field = useMemo(() => makeField(study), [study])
  const mesh = useMemo(() => field.build(), [field])
  const { point, curve, reference, xy, value: z } = field.inspect(value)
  const number = (v: number) => (Math.abs(v) < 1e-10 ? '0' : fmt(v, 4))
  const values = [...xy, z].map((v, i) => axes[i] + ' = ' + number(v))
  const frame = { axes, point, curve, reference, label: values[study.markX ? 0 : 2] }
  function setValue(next: number) {
    setP({ label, value: next })
  }
  useEffect(() => {
    if (!playing) return
    const start = performance.now()
    const base = value >= max ? min : value
    let token = 0
    function advance(now: number) {
      const offset = base - min + ((now - start) * (max - min)) / 9000
      const next = Math.min(max, min + Math.floor(offset / step) * step)
      setValue(Number(next.toFixed(8)))
      if (next >= max - 1e-9) play(false)
      else token = requestAnimationFrame(advance)
    }
    token = requestAnimationFrame(advance)
    return () => cancelAnimationFrame(token)
  }, [playing, study])
  useEffect(() => play(false), [id])
  function adjust(v: number) {
    play(false)
    setValue(v)
  }
  const action = playing ? 'Остановить движение' : 'Двигать сечение'
  return (
    <>
      {calculator.editor}
      {isNorm(id) && <NormsPlane xy={calculator.xy} onChange={calculator.move} />}
      {calculator.example && <p className={s.note}>{calculator.example}</p>}
      <Surface
        scene={{
          kind: 'field',
          section: false,
          mesh,
          frame,
          marker: calculator.marker && field.toScene(calculator.marker),
        }}
        label={axes[2]}
        z={z}
        track={field.track}
        value={value}
        set={adjust}
        description={title + '. ' + values.join(', ') + '.' + (calculator.description ?? '')}
      />
      <div className={s.details}>
        <div className={s.row}>
          <Range label={label} min={min} max={max} step={step} value={value} set={adjust} />
          <Button aria-label={action} title={action} onClick={() => play(!playing)}>
            {playing ? <Pause /> : <Play />}
          </Button>
          <Button
            aria-label="Исходное значение"
            title="Исходное значение"
            onClick={() => adjust(initial)}
          >
            <RotateCcw />
          </Button>
        </div>
        <output className={s.coords} aria-live={playing ? 'off' : 'polite'}>
          <span className={s.probe}>Сечение</span>
          {values.map((v) => (
            <span key={v}>{v}</span>
          ))}
        </output>
      </div>
      <div className={s.bounds}>
        {[study.x, study.y].map(([a, b], i) => (
          <span key={axes[i]}>
            {axes[i]} ∈ [{number(a)}; {number(b)}]
          </span>
        ))}
      </div>
      {id === 'heat' && <HeatProfile time={value} />}
      {(id === 'production' || id === 'utility' || id === 'constraints') && (
        <PlanarModel id={id} value={value} />
      )}
    </>
  )
}
