import { Button } from '@reon-iam/ui-kit/Button/Button'
import { CodeBlock } from '../../CodeBlock'
import { bookMode } from '../../print/bookMode'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { blobUrl, type Material } from '../materials'
import styles from './Blocks.module.css'

export const ReadingMode = createContext<'theory' | 'solution' | 'reference'>('reference')

type Children = { children: ReactNode }

export function Lead({ children }: Children) {
  return <div className={styles.lead}>{children}</div>
}

export function PageHeader({
  kicker,
  title,
  lead,
  color,
}: {
  kicker: string
  title: string
  lead?: ReactNode
  color?: string
}) {
  const mode = useContext(ReadingMode)
  if (mode !== 'reference') return mode === 'theory' && lead ? <Lead>{lead}</Lead> : null
  return (
    <header className={styles.pageHeader} style={{ ['--hc' as string]: color ?? 'var(--accent)' }}>
      <div className={styles.kicker}>{kicker}</div>
      <h1 className={styles.pageTitle}>{title}</h1>
      {lead && <Lead>{lead}</Lead>}
    </header>
  )
}

/** «Раздел 2. Метрические пространства» → «sec-раздел-2-метрические-пространства». */
function slugify(text: string) {
  return (
    'sec-' +
    text
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60)
  )
}

export function Section({
  id,
  title,
  number,
  titleAction,
  aside,
  children,
}: {
  id?: string
  title: string
  number?: number
  titleAction?: ReactNode
  aside?: ReactNode
} & Children) {
  const mode = useContext(ReadingMode)
  if (mode !== 'reference' && (mode === 'solution') !== (id === 'practice')) return null
  return (
    <section id={id ?? slugify(title)} className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <span data-section-title className={styles.sectionTitleText}>
          {number != null && <span className={styles.sectionNumber}>{number}. </span>}
          {title}
        </span>
        {titleAction}
        {aside && <span className={styles.sectionAside}>{aside}</span>}
      </h2>
      {children}
    </section>
  )
}

export function Sub({ id, title, children }: { id?: string; title: string } & Children) {
  return (
    <div id={id} className={styles.sub}>
      <h3 className={styles.subTitle}>{title}</h3>
      {children}
    </div>
  )
}

export function WideTable({ className, children }: { className: string } & Children) {
  return (
    <div className={styles.wideTable}>
      <table className={className}>{children}</table>
    </div>
  )
}

type MaterialLink = Material | { href: string; title: string; hint: string }

export function MaterialRow({ items }: { items: MaterialLink[] }) {
  return (
    <span className={styles.materialRow}>
      {items.map((item) => (
        <Button
          key={item.title}
          variant="toolbar"
          className={styles.material}
          href={'href' in item ? item.href : blobUrl(item.file)}
          target="_blank"
          rel="noopener"
          aria-label={`${item.title} (PDF)`}
          title={'hint' in item ? item.hint : `Открыть PDF · ${item.title}`}
        >
          <span className={styles.materialTag}>PDF</span>
          <span>{item.title}</span>
        </Button>
      ))}
    </span>
  )
}

type PassageProps = { title?: ReactNode } & Children

function Passage({ title, children, className }: PassageProps & { className?: string }) {
  return (
    <div className={className ? `${styles.passage} ${className}` : styles.passage}>
      {title && <h3 className={styles.passageTitle}>{title}</h3>}
      {children}
    </div>
  )
}

export const Def = (p: PassageProps) => <Passage className={styles.definition} {...p} />
export const Thesis = Passage
export const Extra = Passage
export const Thm = (p: PassageProps) => <Passage className={styles.theorem} {...p} />
export const Example = ({ title, children }: PassageProps) => (
  <Passage
    className={styles.example}
    title={
      <>
        <span className={styles.exampleLabel}>Пример{title && '. '}</span>
        {title}
      </>
    }
  >
    {children}
  </Passage>
)
export const Warn = (p: PassageProps) => <Passage title="Замечание" {...p} />
export const Note = (p: PassageProps) => <Passage className={styles.note} {...p} />
export function Erratum({ children }: Children) {
  return (
    <div className={styles.erratum}>
      <strong>Уточнение.</strong> {children}
    </div>
  )
}

type AnalogyProps = {
  title?: ReactNode
  sql?: string
  children?: ReactNode
} & ({ linq?: string; csharp?: never } | { csharp?: string; linq?: never })

// Итерационный метод остаётся примером C#, даже если отдельные суммы вычисляются через LINQ.
export function Analogy({ title, linq, csharp, sql, children }: AnalogyProps) {
  const examples: Record<string, string> = {}
  if (linq) examples.LINQ = linq.trim()
  if (csharp) examples['C#'] = csharp.trim()
  if (sql) examples.SQL = sql.trim()
  const languages = Object.keys(examples)
  const [lang, setLang] = useState(languages[0])
  if (!languages.length) return <Note title={title}>{children}</Note>
  const selected = examples[lang] ? lang : languages[0]
  return (
    <>
      {title && <h3 className={styles.passageTitle}>{title}</h3>}
      {children && <div>{children}</div>}
      {(bookMode ? languages : [selected]).map((language) => (
        <CodeBlock
          key={bookMode ? language : 'example'}
          lang={language}
          languages={bookMode ? undefined : languages}
          onLanguage={setLang}
          title="Пример кода"
          text={examples[language]}
        />
      ))}
    </>
  )
}

export function ComparisonTable({
  columns,
  rows,
}: {
  columns: [string, string, string]
  rows: [criterion: string, left: ReactNode, right: ReactNode][]
}) {
  return (
    <table className={styles.comparison}>
      <thead>
        <tr>
          {columns.map((title) => (
            <th key={title} scope="col">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([criterion, left, right]) => (
          <tr key={criterion}>
            <th scope="row">{criterion}</th>
            <td data-label={columns[1]}>{left}</td>
            <td data-label={columns[2]}>{right}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Сравнение «не путать» в две колонки */
export function Compare({
  left,
  right,
  leftTitle,
  rightTitle,
}: {
  left: ReactNode
  right: ReactNode
  leftTitle: ReactNode
  rightTitle: ReactNode
}) {
  return (
    <div className={styles.compare}>
      <div className={styles.compareCol}>
        <div className={styles.compareTitle}>{leftTitle}</div>
        {left}
      </div>
      <div className={styles.compareVs}>vs</div>
      <div className={styles.compareCol}>
        <div className={styles.compareTitle}>{rightTitle}</div>
        {right}
      </div>
    </div>
  )
}

export function Task({ n, title, children }: { n: string; title: ReactNode } & Children) {
  return (
    <div className={styles.task} data-task={n}>
      <h3 className={styles.taskHead}>
        <span className={styles.taskN}>Задача {n}. </span>
        <span>{title}</span>
      </h3>
      <div className={styles.taskBody}>{children}</div>
    </div>
  )
}

export function Steps({ children }: Children) {
  return <ol className={styles.steps}>{children}</ol>
}

export function Answer({ children }: Children) {
  return (
    <div className={styles.answer}>
      <strong className={styles.answerLabel}>Ответ</strong>
      <div>{children}</div>
    </div>
  )
}

export function Pill({ children, color }: { color?: string } & Children) {
  return (
    <span className={styles.pill} style={{ ['--pc' as string]: color ?? 'var(--accent)' }}>
      {children}
    </span>
  )
}

export function Grid({ children, min = 260 }: { min?: number } & Children) {
  return (
    <div
      className={styles.grid}
      style={{ gridTemplateColumns: `repeat(auto-fit, minmax(min(100%, ${min}px), 1fr))` }}
    >
      {children}
    </div>
  )
}

export function Card({ title, children, color }: { title: ReactNode; color?: string } & Children) {
  return (
    <div className={styles.card} style={{ ['--cc' as string]: color ?? 'var(--accent)' }}>
      <div className={styles.cardTitle}>{title}</div>
      <div className={styles.cardBody}>{children}</div>
    </div>
  )
}
