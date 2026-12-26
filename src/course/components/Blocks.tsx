import { CodeBlock } from '../../CodeBlock'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import styles from './Blocks.module.css'

export const ReadingMode = createContext<'theory' | 'solution' | 'reference'>('reference')

type Children = { children: ReactNode }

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
  if (mode !== 'reference')
    return mode === 'theory' && lead ? <div className={styles.lead}>{lead}</div> : null
  return (
    <header className={styles.pageHeader} style={{ ['--hc' as string]: color ?? 'var(--accent)' }}>
      <div className={styles.kicker}>{kicker}</div>
      <h1 className={styles.pageTitle}>{title}</h1>
      {lead && <div className={styles.lead}>{lead}</div>}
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
  aside,
  children,
}: { id?: string; title: string; aside?: ReactNode } & Children) {
  const mode = useContext(ReadingMode)
  if (mode !== 'reference' && (mode === 'solution') !== (id === 'practice')) return null
  return (
    <section id={id ?? slugify(title)} className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <span data-section-title className={styles.sectionTitleText}>
          {title}
        </span>
        {aside && <span className={styles.sectionAside}>{aside}</span>}
      </h2>
      {children}
    </section>
  )
}

export function Sub({ title, children }: { title: string } & Children) {
  return (
    <div className={styles.sub}>
      <h3 className={styles.subTitle}>{title}</h3>
      {children}
    </div>
  )
}

/** Строка списка материалов: название, вид документа, размер и действия.
 *  `inline` — компактный вид для заголовка раздела: без плашки и на одной строке.
 *  PDF вшиты в сборку, поэтому ссылки не ведут на файл, а открывают его из памяти. */
export function MaterialRow({
  title,
  kind,
  size,
  file,
  onOpen,
  onDownload,
  inline,
}: {
  title: string
  kind: string
  size: number
  file: string
  onOpen: () => void
  onDownload: () => void
  inline?: boolean
}) {
  return (
    <div className={`${styles.material}${inline ? ` ${styles.materialInline}` : ''}`}>
      <span className={styles.materialTag}>PDF</span>
      <a
        className={styles.materialName}
        href={`#${file}`}
        onClick={(e) => {
          e.preventDefault()
          onOpen()
        }}
        title={`Открыть: ${title}`}
      >
        <span className={styles.materialTitle}>{title}</span>
        <span className={styles.materialMeta}>
          <span className={styles.materialKind}>
            {kind}
            <span className={styles.materialDot}>·</span>
          </span>
          {fmtSize(size)}
        </span>
      </a>
      <a
        className={styles.materialAct}
        href={`#${file}`}
        onClick={(e) => {
          e.preventDefault()
          onDownload()
        }}
        title="Скачать файл"
        aria-label={`Скачать: ${title}`}
      >
        <Icon name="download" size={15} />
      </a>
    </div>
  )
}

function fmtSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} МБ`
  return `${Math.round(bytes / 1024)} КБ`
}

type BoxKind = 'def' | 'thm' | 'thesis' | 'example' | 'warn' | 'erratum' | 'note' | 'extra'

const kindLabel: Record<BoxKind, string> = {
  def: 'Определение',
  thm: 'Теорема / утверждение',
  thesis: 'Тезис',
  example: 'Пример',
  warn: 'Не путать',
  erratum: 'Опечатка в лекции',
  note: 'Замечание',
  extra: 'Дополнение (нет в лекции, но нужно)',
}

const kindIcon: Record<BoxKind, IconName> = {
  def: 'bookOpen',
  thm: 'checkCircle',
  thesis: 'bulb',
  example: 'flask',
  warn: 'alert',
  erratum: 'alertCircle',
  note: 'info',
  extra: 'plusCircle',
}

function Box({ kind, title, children }: { kind: BoxKind; title?: ReactNode } & Children) {
  return (
    <div className={`${styles.box} ${styles[kind]}`}>
      <div className={styles.boxHead}>
        <span className={styles.boxIcon}>
          <Icon name={kindIcon[kind]} size={17} />
        </span>
        <span className={styles.boxHeadText}>
          <span className={styles.boxKind}>{kindLabel[kind]}</span>
          {title && <span className={styles.boxTitle}>{title}</span>}
        </span>
      </div>
      <div className={styles.boxBody}>{children}</div>
    </div>
  )
}

export const Def = (p: { title?: ReactNode } & Children) => <Box kind="def" {...p} />
export const Thm = (p: { title?: ReactNode } & Children) => <Box kind="thm" {...p} />
export const Thesis = (p: { title?: ReactNode } & Children) => <Box kind="thesis" {...p} />
export const Example = (p: { title?: ReactNode } & Children) => <Box kind="example" {...p} />
export const Warn = (p: { title?: ReactNode } & Children) => <Box kind="warn" {...p} />
export const Erratum = (p: { title?: ReactNode } & Children) => <Box kind="erratum" {...p} />
export const Note = (p: { title?: ReactNode } & Children) => <Box kind="note" {...p} />
export const Extra = (p: { title?: ReactNode } & Children) => <Box kind="extra" {...p} />

/** Аналогия: математика ↔ LINQ ↔ SQL */
export function Analogy({
  title,
  csharp,
  sql,
  children,
}: {
  title?: ReactNode
  csharp?: string
  sql?: string
  children?: ReactNode
}) {
  const tabs = [csharp && 'LINQ', sql && 'SQL'].filter(Boolean) as string[]
  const [tab, setTab] = useState(0)
  const current = tabs[tab]
  return (
    <div className={styles.analogy}>
      <div className={styles.analogyHead}>
        <span className={styles.boxIcon}>
          <Icon name="braces" size={17} />
        </span>
        <span className={styles.boxHeadText}>
          <span className={styles.analogyKind}>Аналогия для разработчика</span>
          {title && <span className={styles.boxTitle}>{title}</span>}
        </span>
      </div>
      {children && <div className={styles.analogyText}>{children}</div>}
      {tabs.length > 0 && (
        <>
          <div className={styles.tabs}>
            {tabs.map((t, i) => (
              <button
                key={t}
                className={`${styles.tab} ${i === tab ? styles.tabActive : ''} ${t.startsWith('C#') ? styles.tabCs : styles.tabSql}`}
                onClick={() => setTab(i)}
              >
                {t}
              </button>
            ))}
          </div>
          {current === 'LINQ' && csharp && (
            <CodeBlock
              lang="C#"
              filename="example.cs"
              title={title ?? 'Пример LINQ'}
              text={csharp.trim()}
            />
          )}
          {current === 'SQL' && sql && (
            <CodeBlock
              lang="SQL"
              filename="example.sql"
              title={title ?? 'Пример запроса'}
              text={sql.trim()}
            />
          )}
        </>
      )}
    </div>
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
      <div className={styles.taskHead}>
        <span className={styles.taskN}>
          <Icon name="clipboard" size={16} />
          {n}
        </span>
        <div className={styles.taskTitle}>{title}</div>
      </div>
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
      <span className={styles.answerLabel}>
        <Icon name="check" size={14} /> Ответ
      </span>
      <div>{children}</div>
    </div>
  )
}

export function Spoiler({ title, children }: { title: string } & Children) {
  return (
    <details className={styles.spoiler}>
      <summary>{title}</summary>
      <div className={styles.spoilerBody}>{children}</div>
    </details>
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
      style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}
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
