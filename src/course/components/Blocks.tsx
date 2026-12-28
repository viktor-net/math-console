import { Button } from '@reon-iam/ui-kit/Button/Button'
import { CodeBlock } from '../../CodeBlock'
import { GraphTarget, ModelLink } from '../../GraphLinks'
import { sections } from '../../surface/catalog.ts'
import { Progressive } from '../../Progressive'
import { prose } from '../../prose'
import { bookMode } from '../../print/bookMode'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { blobUrl, type Material } from '../materials'
import styles from './Blocks.module.css'

export const ReadingContext = createContext<{ solution: boolean; chapter: number } | null>(null)

type Children = { children: ReactNode }

// В решении Section сразу выбирает единственный раздел practice.
// В теории показываем вступление и начало первого раздела вместе.
export function Lecture({ children }: Children) {
  const reading = useContext(ReadingContext)
  return reading?.solution || bookMode ? children : <Progressive first={2}>{children}</Progressive>
}

export function Lead({ children }: Children) {
  return <div className={styles.lead}>{prose(children)}</div>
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
  const reading = useContext(ReadingContext)
  if (reading) return !reading.solution && lead ? <Lead>{lead}</Lead> : null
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

export function Variant({ chapter }: { chapter: number }) {
  return chapter > 1 && chapter < 12 ? <span className={styles.variant}>Вариант 2</span> : null
}

export function Section({
  id,
  slug,
  title,
  number,
  titleAction,
  aside,
  children,
}: {
  id?: string
  slug?: string
  title: string
  number?: number
  titleAction?: ReactNode
  aside?: ReactNode
} & Children) {
  const reading = useContext(ReadingContext)
  const target = useContext(GraphTarget)
  if (reading && reading.solution !== (id === 'practice')) return null
  const topics =
    !bookMode && reading && number && !reading.solution
      ? sections
          .find((g) => g.chapter === reading.chapter)
          ?.topics.filter(
            (t) =>
              (!t.legacy || (target && t.models.includes(target))) &&
              !t.inline &&
              (t.section === number || t.related?.some(([n]) => n === number)),
          )
      : undefined
  return (
    <section id={id ?? slugify(title)} className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <span data-section-title data-section-key={slug ?? id} className={styles.sectionTitleText}>
          {number != null && <span className={styles.sectionNumber}>{number}. </span>}
          {prose(title)}
        </span>
        {reading?.solution && <Variant chapter={reading.chapter} />}
        {titleAction}
        {aside && <span className={styles.sectionAside}>{aside}</span>}
      </h2>
      <Progressive batch={reading?.solution ? 1 : 3}>
        {prose(children)}
        {topics?.map(({ models }) => (
          <ModelLink key={models[0]} id={models[0]} section={number} />
        ))}
      </Progressive>
    </section>
  )
}

export function Sub({
  id,
  slug,
  title,
  inContents,
  children,
}: { id?: string; slug?: string; title: string; inContents?: boolean } & Children) {
  return (
    <div id={id} className={styles.sub}>
      <h3
        className={styles.subTitle}
        data-section-title={inContents || undefined}
        data-section-key={slug ?? id}
      >
        {prose(title)}
      </h3>
      {prose(children)}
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
      {title && <h3 className={styles.passageTitle}>{prose(title)}</h3>}
      {prose(children)}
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
      <strong>Уточнение.</strong> {prose(children)}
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
      {title && <h3 className={styles.passageTitle}>{prose(title)}</h3>}
      {children && <div>{prose(children)}</div>}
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
              {prose(title)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([criterion, left, right]) => (
          <tr key={criterion}>
            <th scope="row">{prose(criterion)}</th>
            <td data-label={columns[1]}>{prose(left)}</td>
            <td data-label={columns[2]}>{prose(right)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function Task({ n, title, children }: { n: string; title: ReactNode } & Children) {
  return (
    <div className={styles.task} data-task={n}>
      <h3 className={styles.taskHead}>
        <span className={styles.taskN}>Задача {n}. </span>
        <span>{prose(title)}</span>
      </h3>
      <div className={styles.taskBody}>
        <Progressive batch={2}>{prose(children)}</Progressive>
      </div>
    </div>
  )
}

export function Steps({ children }: Children) {
  return <ol className={styles.steps}>{prose(children)}</ol>
}

export function Answer({ children }: Children) {
  return (
    <div className={styles.answer}>
      <strong className={styles.answerLabel}>Ответ</strong>
      <div>{prose(children)}</div>
    </div>
  )
}

export function Card({ title, children, color }: { title: ReactNode; color?: string } & Children) {
  return (
    <div className={styles.card} style={{ ['--cc' as string]: color ?? 'var(--accent)' }}>
      <div className={styles.cardTitle}>{title}</div>
      <div className={styles.cardBody}>{prose(children)}</div>
    </div>
  )
}
