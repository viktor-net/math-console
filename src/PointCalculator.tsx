import { useId, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { fmt } from './Controls'
import type { Point } from './math/common.ts'
import { studies, type GraphKey } from './surface/catalog.ts'
import { calculatePoint, coordinate, isNorm } from './surface/point.ts'
import s from './PointCalculator.module.css'

type Draft = [string | undefined, string | undefined]

function display(value: number) {
  if (value === Math.PI / 2) return 'π/2'
  if (value === Math.PI / 4) return 'π/4'
  if (value === Math.PI) return 'π'
  if (value === 2 * Math.PI) return '2π'
  if (value === 1 / 12) return '1/12'
  if (value === 13 / 6) return '13/6'
  return fmt(value, 8)
}

// Сечение и траектория остаются ориентирами при проверке произвольной точки.
// Для сравнения трёх норм сохраняем один вектор при смене вкладки.
export function usePointCalculator(id: GraphKey | undefined, section = false) {
  const [drafts, setDrafts] = useState<Partial<Record<GraphKey, Draft>>>({})
  const feedback = useId()
  if (!id) return {}
  const study = id === 'search' ? null : studies[id]
  const axes = study?.axes ?? ['x', 'y', 'f']
  const norm = isNorm(id)
  const key = norm ? 'length' : id
  const draft = drafts[key]
  const initial: Point = norm
    ? [0.6, 0.8]
    : study
      ? study.probe(study.control.initial)
      : section
        ? [0, 0]
        : [-1, 3]
  // Не округляем вторую координату до точности подписи при редактировании первой.
  const numbers = initial.map((v, i) => (draft?.[i] === undefined ? v : coordinate(draft[i])))
  const [x, y] = numbers
  const result = x === null || y === null ? null : calculatePoint(id, [x, y], section)
  const invalid = numbers.map((v, i) => {
    if (v === null) return true
    if (!study || norm) return false
    const [lo, hi] = i === 0 ? study.x : study.y
    return v < lo || v > hi
  })
  const bad = invalid.indexOf(true)
  let message = result?.note ?? ''
  if (!result) {
    if (bad < 0) message = 'Значение слишком велико для расчёта.'
    else if (numbers[bad] === null) message = 'Введите число для ' + axes[bad] + '.'
    else {
      const [a, b] = bad === 0 ? study!.x : study!.y
      message = 'Для ' + axes[bad] + ' введите число от ' + display(a) + ' до ' + display(b) + '.'
    }
  }
  const reading = result ? axes[2] + ' = ' + fmt(Math.abs(result.value) < 1e-12 ? 0 : result.value) : ''
  const description = result
    ? ` Выбранная точка. ${axes[0]} = ${display(result.xy[0])}, ${axes[1]} = ${display(result.xy[1])}, ${reading}. ${message}`.trimEnd()
    : ''
  let example: string | undefined
  if (norm && draft && result) {
    const distance = result.value - 1
    const where = Math.abs(distance) < 1e-12 ? 'на границе' : distance < 0 ? 'внутри' : 'вне'
    example =
      'Конец вектора (' + result.xy.map(display).join('; ') + ') лежит ' + where + ' единичного шара.'
  }
  const editor = (
    <div className={s.calculator} role="group" aria-label="Значение в точке">
      {initial.map((v, i) => (
        <label key={i}>
          {axes[i]}
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={invalid[i]}
            aria-describedby={message ? feedback : undefined}
            value={draft?.[i] ?? display(v)}
            onChange={(e) => {
              const next: Draft = draft ? [...draft] : [undefined, undefined]
              next[i] = e.currentTarget.value
              setDrafts({ ...drafts, [key]: next })
            }}
          />
        </label>
      ))}
      <strong className={s.result} data-visible={result?.visible} aria-live="polite">
        {reading || axes[2] + ' = —'}
      </strong>
      <Button disabled={!draft} onClick={() => setDrafts({ ...drafts, [key]: undefined })}>
        К примеру
      </Button>
      {message && (
        <span id={feedback} className={s.note} aria-live="polite">
          {message}
        </span>
      )}
    </div>
  )
  function move(xy: Point) {
    setDrafts({ ...drafts, [key]: [display(xy[0]), display(xy[1])] })
  }
  return {
    editor,
    example,
    description,
    xy: result?.xy,
    move,
    marker: result?.visible ? result.xy : undefined,
  }
}
