import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { SingleChoiceField, SegmentedControl } from '@reon-iam/ui-kit/controls'
import { TableHead, TableBody, TableColumn } from '@reon-iam/ui-kit/DataTable/TableParts'
import { InfoCallout } from '@reon-iam/ui-kit/InfoCallout/InfoCallout'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, Download } from 'lucide-react'
import s from './Layout.module.css'
import { bookMode } from './print/bookMode'
import { Progressive } from './Progressive'
import { labTabs, link } from './routes'
import { prose } from './prose'

export function fmt(v: number, d = 6) {
  if (!Number.isFinite(v)) return '—'
  if (v !== 0 && (Math.abs(v) < 10 ** -Math.min(d, 4) || Math.abs(v) >= 1e7)) return sci(v)
  return String(+v.toFixed(d)).replace('.', ',').replace('-', '−')
}
export const sci = (v: number) =>
  v === 0 ? '0' : v.toExponential(2).replace('.', ',').replaceAll('-', '−')
export const vector = (v: number[], d = 6) => '(' + v.map((x) => fmt(x, d)).join(' ; ') + ')'
export function Tabs({
  labels,
  index,
  set,
  label = 'Раздел работы',
}: {
  labels: string[]
  index: number
  set: (n: number) => void
  label?: string
}) {
  if (bookMode)
    return (
      <p>
        {label} — <b>{labels[index]}</b>
      </p>
    )
  return (
    <div className={s.tabs}>
      <SegmentedControl
        ariaLabel={label}
        value={String(index)}
        options={labels.map((label, i) => ({ label, key: String(i) }))}
        onChange={(v) => set(+v)}
      />
    </div>
  )
}
export const LabSection = createContext('')

export function LabSections<N extends keyof typeof labTabs>({
  chapter,
  sections,
}: {
  chapter: N
  sections: Record<keyof (typeof labTabs)[N], ReactNode>
}) {
  const selected = useContext(LabSection)
  const tabs = labTabs[chapter]
  const keys = Object.keys(tabs) as (keyof typeof tabs & string)[]
  const tab = Math.max(
    0,
    keys.findIndex((key) => key === selected),
  )
  if (bookMode) {
    return keys.map((key) => (
      <section key={key} data-experiment="">
        <h2>{String(tabs[key])}</h2>
        {sections[key]}
      </section>
    ))
  }
  return (
    <>
      <Tabs
        labels={Object.values(tabs)}
        index={tab}
        set={(i) => {
          location.hash = link(chapter, 'lab') + (i ? '/' + keys[i] : '')
        }}
      />
      <Progressive key={tab} first={0}>
        {sections[keys[tab]]}
      </Progressive>
    </>
  )
}

// Таблицы всех методов доступны в книге, в приложении переключаются по одной.
export function MethodTables({
  names,
  selected,
  children,
}: {
  names: string[]
  selected: number
  children: (index: number) => ReactNode
}) {
  if (!bookMode) return children(selected)
  return names.map((name, i) => (
    <Fragment key={name}>
      <h3>{name}</h3>
      {children(i)}
    </Fragment>
  ))
}

export function Choice({
  label,
  items,
  index,
  set,
}: {
  label: string
  items: string[]
  index: number
  set: (n: number) => void
}) {
  if (bookMode)
    return (
      <p>
        {label} — <b>{items[index]}</b>
      </p>
    )
  return (
    <div className={s.field}>
      <SingleChoiceField
        label={label}
        value={String(index)}
        options={items.map((label, i) => ({ key: String(i), label }))}
        onChange={(value) => set(Number(value))}
      />
    </div>
  )
}
export function Range({
  label,
  min,
  max,
  step = 1,
  value,
  set,
}: {
  label: string
  min: number
  max: number
  step?: number
  value: number
  set: (v: number) => void
}) {
  return (
    <label className={s.range}>
      <span>
        {label}
        <b>{fmt(value)}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}
type StepProps = {
  step: number
  max: number
  set: (n: number) => void
  playback?: { playing: boolean; play: (playing: boolean) => void }
}
export function Steps({ step, max, set, playback }: StepProps) {
  const [local, setLocal] = useState(false)
  const { playing, play } = playback ?? { playing: local, play: setLocal }
  useEffect(() => {
    if (!playing) return
    if (step >= max) {
      play(false)
      return
    }
    const timer = setTimeout(() => set(step + 1), Math.max(110, Math.min(700, 9000 / max)))
    return () => clearTimeout(timer)
  }, [playing, step, max, set, play])
  function to(n: number) {
    play(false)
    set(n)
  }
  return (
    <div className={s.steps}>
      <label className={s.range}>
        <span>
          Шаг{' '}
          <b>
            {step} из {max}
          </b>
        </span>
        <input
          aria-label="Шаг"
          type="range"
          min={0}
          max={max}
          value={step}
          onChange={(e) => to(e.currentTarget.valueAsNumber)}
        />
      </label>
      <div>
        <Button title="В начало" aria-label="В начало" onClick={() => to(0)}>
          <RotateCcw />
        </Button>
        <Button aria-label="Предыдущий шаг" disabled={!step} onClick={() => to(step - 1)}>
          <ChevronLeft />
        </Button>
        <Button
          className={s.play}
          onClick={() => {
            if (step === max) set(0)
            play(!playing)
          }}
        >
          {playing ? (
            <>
              <Pause />
              Пауза
            </>
          ) : (
            <>
              <Play fill="currentColor" />
              Пуск
            </>
          )}
        </Button>
        <Button aria-label="Следующий шаг" disabled={step === max} onClick={() => to(step + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
export function Card({
  title,
  extra,
  children,
}: {
  title?: ReactNode
  extra?: ReactNode
  children: ReactNode
}) {
  return (
    <section className={s.card}>
      {title && (
        <div className={s.cardHead}>
          <h2>{prose(title)}</h2>
          {extra}
        </div>
      )}
      {prose(children)}
    </section>
  )
}
export function Stats({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className={s.stats}>
      {items.map(([a, b], i) => (
        <div key={i}>
          <dt>{prose(a)}</dt>
          <dd>{b}</dd>
        </div>
      ))}
    </dl>
  )
}
export function Note({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={s.note}>
      <InfoCallout title={title}>{prose(children)}</InfoCallout>
    </div>
  )
}
type TableProps = {
  head: string[]
  rows: ReactNode[][]
  active?: number
  textColumns?: number[]
}

export function Table({ head, rows, active, textColumns }: TableProps) {
  const align = (index: number) => (textColumns?.includes(index) ? s.textCell : undefined)
  return (
    <div className={s.scroll}>
      <table>
        <TableHead>
          {head.map((v, i) => (
            <TableColumn key={i} className={align(i)}>
              {v}
            </TableColumn>
          ))}
        </TableHead>
        <TableBody>
          {rows.map((row, i) => (
            <tr key={i} className={i === active ? s.highlight : ''}>
              {row.map((v, j) => (
                <td key={j} className={align(j)}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </TableBody>
      </table>
    </div>
  )
}
export function Csv({ data, labels }: { data: number[][]; labels: string[] }) {
  function save() {
    const body = [
      labels.join(';'),
      ...data.map((row) => row.map((v) => String(v).replace('.', ',')).join(';')),
    ].join('\r\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob(['\uFEFF', body], { type: 'text/csv;charset=utf-8' }))
    link.download = 'experiment-' + location.hash.slice(1).replaceAll('/', '-') + '.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <Button variant="primary" onClick={save}>
      <Download /> CSV
    </Button>
  )
}
