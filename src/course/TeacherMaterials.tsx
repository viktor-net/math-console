import { Text } from './Lesson'
import { prose } from '../prose'
import { Progressive } from '../Progressive'
import { MB } from './components/Tex'
import type { Original } from './originals'
import app from '../App.module.css'
import styles from './TeacherMaterials.module.css'

type Cell = string | { value: string; rows?: number; cols?: number }
type Block =
  | string
  | { heading: string; short?: string }
  | { sub: string }
  | { formula: string; label?: string }
  | { table: Cell[][] }
  | { image: string; caption: string; width: number; height: number }

// Содержимое входит в index.html и не требует fetch при открытии с диска.
const sources = import.meta.glob<Block[]>('./sources/*.json', { import: 'default', eager: true })

function SourceTable({ rows }: { rows: Cell[][] }) {
  const headerRows = Math.max(1, ...rows[0].map((c) => (typeof c === 'string' ? 1 : (c.rows ?? 1))))
  const tableRows = rows.map((row, i) => {
    const Tag = i < headerRows ? 'th' : 'td'
    return (
      <tr key={i}>
        {row.map((cell, j) => {
          const { value, rows, cols } = typeof cell === 'string' ? { value: cell } : cell
          return (
            <Tag key={j} rowSpan={rows} colSpan={cols}>
              {value.split('\n').map((line, k) => (
                <div key={k}>
                  <Text value={line} />
                </div>
              ))}
            </Tag>
          )
        })}
      </tr>
    )
  })
  return (
    <table>
      <thead>{tableRows.slice(0, headerRows)}</thead>
      <tbody>{tableRows.slice(headerRows)}</tbody>
    </table>
  )
}

function Passage({ block }: { block: Block }) {
  if (typeof block === 'string')
    return (
      <p>
        <Text value={block} />
      </p>
    )
  if ('heading' in block)
    return (
      <h2 data-section-title data-toc-label={block.short ?? block.heading}>
        {prose(block.heading)}
      </h2>
    )
  if ('sub' in block)
    return (
      <h3>
        <Text value={block.sub} />
      </h3>
    )
  if ('formula' in block) return <MB label={block.label}>{block.formula}</MB>
  if ('table' in block) return <SourceTable rows={block.table} />
  return (
    <figure>
      <img
        src={'./materials/figures/' + block.image}
        alt=""
        width={block.width}
        height={block.height}
        loading="lazy"
      />
      <figcaption>{prose(block.caption)}</figcaption>
    </figure>
  )
}

// Номера фрагментов в перечне вопросов отсчитываются с единицы.
export function MaterialExcerpt({ file, positions }: { file: string; positions: number[] }) {
  const blocks = sources['./sources/' + file.replace(/\.pdf$/, '.json')]
  return (
    <div className={app.reading}>
      <div className={styles.document}>
        {positions.map((position, i) => (
          <div key={position}>
            {i > 0 && position !== positions[i - 1] + 1 && <p>…</p>}
            <Passage block={blocks[position - 1]} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function TeacherMaterials({ n, material }: { n: number; material: Original }) {
  const blocks = sources['./sources/' + material.file.replace(/\.pdf$/, '.json')]
  return (
    <article
      key={material.file}
      data-reading=""
      aria-label="Материалы преподавателя"
      className={app.reading}
    >
      <div className={styles.document}>
        <div className={styles.label}>
          {material.title === 'Задачник'
            ? 'Задачник по функциональному анализу · Краткие решения'
            : material.title + ' ' + n}
          {n === 5 && material.title === 'Лекция' && ' · Сокращённая запись'}
        </div>
        <Progressive first={4} batch={10}>
          {blocks.map((block, i) => (
            <Passage key={i} block={block} />
          ))}
        </Progressive>
      </div>
    </article>
  )
}
