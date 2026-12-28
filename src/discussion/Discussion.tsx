import { memo, useDeferredValue, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, ExternalLink, Printer } from 'lucide-react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { MaterialExcerpt } from '../course/TeacherMaterials'
import { OriginalClips } from './OriginalClips'
import { dialogTitles } from '../dialogTabs'
import {
  bySource,
  comparison,
  discussionText,
  documents,
  filterQuestions,
  kinds,
  locationLabel,
  questions,
  related,
  versions,
  type Item,
} from './catalog'
import s from './Discussion.module.css'

const present = new Set(questions.map((q) => q.source))
const sources = [
  { key: '', label: 'Все материалы' },
  { key: 'lectures', label: 'Все лекции' },
  { key: 'tasks', label: 'Все задания' },
  ...documents.filter((d) => present.has(d.key)),
]
function options(first: string, labels: Record<string, string>, values: string[]) {
  const used = new Set(values)
  return [
    { key: '', label: first },
    ...Object.entries(labels)
      .filter(([k]) => used.has(k))
      .map(([key, label]) => ({ key, label })),
  ]
}
const kindsList = options(
  'Все типы',
  kinds,
  questions.map((q) => q.kind),
)
const webList = options(
  'Веб-версия',
  versions,
  questions.map((q) => q.web),
)
function Filter({
  values,
  value,
  change,
}: {
  values: { key: string; label: string }[]
  value: string
  change: (k: string) => void
}) {
  const label = values.find((o) => o.key === value)!.label
  return (
    <SingleChoiceFilter
      groupLabel={values[0].label}
      label={label}
      triggerLabel={values[0].label + ' — ' + label}
      options={values}
      value={value}
      onChange={change}
    />
  )
}

function CopyButton({ item }: { item: Item }) {
  const [message, setMessage] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(discussionText([item]))
      setMessage('Скопировано')
    } catch {
      setMessage('Выделите текст вручную')
    }
    window.setTimeout(() => setMessage(''), 2200)
  }
  return (
    <Button
      type="button"
      className={s.action}
      onClick={copy}
      title="Скопировать источник, сравнение, обоснование и вопрос"
      aria-live="polite"
    >
      {message === 'Скопировано' ? <Check size={15} /> : <Copy size={15} />}
      {message || 'Копировать'}
    </Button>
  )
}

const Entry = memo(function Entry({
  item,
  focused,
  excerpt,
}: {
  item: Item
  focused: boolean
  excerpt: (q: Item) => void
}) {
  const extra = related[item.related as keyof typeof related]
  const title = item.number + '. ' + item.place
  return (
    <section className={s.entry} data-question={item.id}>
      <div className={s.meta}>
        <h3>
          {focused ? (
            title
          ) : (
            <a title="Открыть только этот вопрос" href={'#/discussion/' + item.id}>
              {title}
            </a>
          )}
        </h3>
        <span data-kind={item.kind}>{kinds[item.kind as keyof typeof kinds]}</span>
        {item.parallel && <span>Также в лекции 3</span>}
      </div>
      <OriginalClips item={item} />
      <dl className={s.comparison}>
        {comparison(item).map(({ label, parts }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</dd>
          </div>
        ))}
      </dl>
      <p>
        <b>Проверка</b> {item.reason}
      </p>
      <p className={s.question}>{item.question}</p>
      <div className={s.actions}>
        {item.blocks.length ? (
          <Button
            className={s.action}
            onClick={() => excerpt(item)}
            aria-haspopup="dialog"
            title="Показать фрагмент из вкладки «Материалы»"
          >
            Открыть веб-версию
          </Button>
        ) : (
          <span>Нет фрагмента в веб-версии</span>
        )}
        {extra && (
          <a className={s.action} href={extra.href} title={extra.hint} target="_blank" rel="noopener">
            <ExternalLink size={14} />
            {extra.label}
          </a>
        )}
        <CopyButton item={item} />
      </div>
    </section>
  )
})

export function Discussion({ focus }: { focus: string }) {
  const [source, setSource] = useState('')
  const [kind, setKind] = useState('')
  const [web, setWeb] = useState('')
  const [query, search] = useState('')
  const [excerpt, show] = useState<Item | null>(null)
  const [printing, setPrinting] = useState(false)
  async function printQuestions() {
    setPrinting(true)
    try {
      const images = document.querySelectorAll<HTMLImageElement>('[data-question] img')
      await Promise.all(
        Array.from(images, (img) => {
          img.loading = 'eager'
          return img.decode().catch(() => undefined)
        }),
      )
      window.print()
    } finally {
      setPrinting(false)
    }
  }
  const q = useDeferredValue(query)
  const items = filterQuestions({ source, kind, web, query: q, focus })
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    if (!groups.has(item.source)) groups.set(item.source, [])
    groups.get(item.source)!.push(item)
  }
  function reset() {
    search('')
    setSource('')
    setKind('')
    setWeb('')
  }
  return (
    <article className={s.page}>
      <header className={s.header}>
        <div className={s.tools}>
          {focus ? (
            <a className={s.back} href="#/discussion">
              ← Все вопросы
            </a>
          ) : (
            <>
              <div className={s.filters}>
                <Filter values={sources} value={source} change={setSource} />
                <Filter values={kindsList} value={kind} change={setKind} />
                {(query || source || kind || web) && (
                  <Button className={s.link} onClick={reset}>
                    Сбросить
                  </Button>
                )}
              </div>
              <div className={s.search}>
                <SearchField
                  label="Поиск по вопросам"
                  placeholder="№ вопроса, тема или формула"
                  shortPlaceholder="Поиск"
                  query={query}
                  onQuery={search}
                  count={items.length}
                />
              </div>
            </>
          )}
          <div className={s.end}>
            {!focus && webList.length > 2 && <Filter values={webList} value={web} change={setWeb} />}
            <Button
              variant="toolbar"
              className={s.print}
              disabled={!items.length || printing}
              onClick={printQuestions}
            >
              <Printer size={16} />
              {printing ? 'Подготовка…' : 'Печать'}
            </Button>
          </div>
        </div>
        {!focus && (
          <p className={s.legend}>
            <span>Исходная запись преподавателя</span>
            <span>Уже внесённое исправление в веб-версии</span>
          </p>
        )}
        {source === 'l3' && (
          <p className={s.lead}>
            Последние разделы повторяются в лекции 4. Общие вопросы приведены один раз.
          </p>
        )}
      </header>
      {!focus && items.length > 0 && (
        <p className={s.printIntro}>
          Связанные строки одного расчёта разобраны вместе. Для сверки указаны страницы исходных
          материалов.
        </p>
      )}
      {!items.length && (
        <p className={s.empty}>
          {focus ? 'Этот вопрос не вошёл в проверенный список.' : 'По этим условиям вопросов нет.'}
        </p>
      )}
      {[...groups].map(([key, rows]) => (
        <section key={key} className={s.group}>
          <h2
            data-section-title=""
            data-section-key={key.replace(/^l(\d+)$/, 'lecture-$1').replace(/^p(\d+)$/, 'assignment-$1')}
          >
            {bySource.get(key)!.label}
          </h2>
          {rows.map((item) => (
            <Entry key={item.id} item={item} focused={!!focus} excerpt={show} />
          ))}
        </section>
      ))}
      {excerpt &&
        createPortal(
          <Dialog
            title={dialogTitles.excerpt}
            size={{ width: '850px', maxHeight: '90dvh' }}
            onClose={() => show(null)}
          >
            <div className={s.excerpt} data-reading="">
              <h3>
                {excerpt.number}. {locationLabel(excerpt)}
              </h3>
              <p>{versions[excerpt.web as keyof typeof versions]}</p>
              <MaterialExcerpt
                file={bySource.get(excerpt.source)!.material.file}
                positions={excerpt.blocks}
              />
            </div>
          </Dialog>,
          document.body,
        )}
    </article>
  )
}
