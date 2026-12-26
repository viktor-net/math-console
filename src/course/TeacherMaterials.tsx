import { useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import { Tabs } from '../Controls'
import { blobUrl } from './materials'
import { chapterFiles, originalPage } from './originals'
import styles from '../App.module.css'

export function TeacherMaterials({ n }: { n: number }) {
  const [index, select] = useState(0)
  const files = chapterFiles(n)
  const { file, title, pages } = files[index]
  const url = blobUrl(file)

  return (
    <section className={styles.sheet} aria-label="Материалы преподавателя">
      <div className={styles.sheetBar}>
        {files.length > 1 ? (
          <Tabs label="Документ" labels={files.map((f) => f.title)} index={index} set={select} />
        ) : (
          <strong>Лекция {n}</strong>
        )}
        <div className={styles.documentLinks}>
          <a href={url} target="_blank" rel="noopener">
            <ExternalLink size={16} />
            Открыть PDF
          </a>
          <a href={url} download={file}>
            <Download size={16} />
            Скачать PDF
          </a>
        </div>
      </div>
      {Array.from({ length: pages }, (_, i) => {
        const label = `Страница ${i + 1} из ${pages}`
        return (
          <figure
            key={file + i}
            className={`${styles.paper} ${styles.original}`}
            aria-label={label}
            data-section-title
          >
            <figcaption>{label}</figcaption>
            <img
              src={originalPage(file, i + 1)}
              alt={`${title}, глава ${n}, ${label.toLowerCase()}`}
              width="1584"
              height="2240"
              loading={i ? 'lazy' : 'eager'}
            />
          </figure>
        )
      })}
    </section>
  )
}
