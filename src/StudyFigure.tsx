import { useEffect, useMemo, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Boxes, Play, Pause, RotateCcw } from 'lucide-react'
import { fmt, Range, Tabs } from './Controls'
import { Surface } from './Surface'
import { bookMode } from './print/bookMode'
import { prose } from './prose'
import { makeField, type Study } from './surface/field.ts'
import { graphUrl, graphAnchor, shortNames, studies, type StudyKey } from './surface/catalog.ts'
import s from './StudyFigure.module.css'

type Props = {
  models: StudyKey[]
  overrides?: Partial<Record<StudyKey, Study>>
  selected?: StudyKey
  parameter?: { value: number; set: (v: number) => void }
  lab?: boolean
}
export function StudyFigure(props: Props) {
  if (bookMode) return null
  return <StudyContent {...props} />
}

function StudyContent({ models, selected, overrides, lab, parameter }: Props) {
  const [index, select] = useState(() =>
    Math.max(
      0,
      models.findIndex((k) => k === graphAnchor(location.hash)),
    ),
  )
  const id = selected ?? models[index]
  const study = overrides?.[id] ?? studies[id]
  const { title, formula, axes, note, control } = study
  const { label, min, max, step, initial } = control
  const [p, setP] = useState<{ label: string; value: number } | null>(null)
  const [playing, play] = useState(false)
  const value =
    parameter?.value ?? (p?.label === label ? Math.min(max, Math.max(min, p.value)) : initial)
  const field = useMemo(() => makeField(study), [study])
  const mesh = useMemo(() => field.build(), [field])
  const { point, curve, reference, xy, value: z } = field.inspect(value)
  const number = (v: number) => (Math.abs(v) < 1e-10 ? '0' : fmt(v, 4))
  const values = [...xy, z].map((v, i) => axes[i] + ' = ' + number(v))
  const frame = { axes, point, curve, reference, label: values[study.markX ? 0 : 2] }
  const Heading = lab ? 'h2' : 'h3'
  function setValue(next: number) {
    if (parameter) parameter.set(next)
    else setP({ label, value: next })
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
  function adjust(v: number) {
    play(false)
    setValue(v)
  }
  function change(i: number) {
    play(false)
    if (selected) location.hash = graphUrl(models[i])
    else select(i)
  }
  const action = playing ? 'Остановить движение' : 'Двигать сечение'
  return (
    <figure className={s.figure} data-surface={id}>
      <figcaption className={s.caption}>
        <Heading data-section-title="" data-toc-label={'3D · ' + title}>
          {prose(title)}
        </Heading>
        {!selected && (
          <a href={graphUrl(id)} className={s.link}>
            <Boxes size={17} aria-hidden="true" />
            Все 3D-графики
          </a>
        )}
      </figcaption>
      <div className={s.equation}>{formula}</div>
      {models.length > 1 && (
        <Tabs
          label="Модель"
          labels={models.map((k) => shortNames[k] ?? studies[k].title)}
          index={models.indexOf(id)}
          set={change}
        />
      )}
      <Surface
        scene={{ kind: 'field', section: false, mesh, frame }}
        label={axes[2]}
        z={z}
        track={field.track}
        value={value}
        set={adjust}
        description={title + '. ' + values.join(', ') + '.'}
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
      <p className={s.note}>{prose(note)}</p>
    </figure>
  )
}
