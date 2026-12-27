import { originalPage, type Original } from './originals'
import styles from '../App.module.css'

type Props = {
  n: number
  material: Original
}

export function TeacherMaterials({ n, material }: Props) {
  const { file, title, pages } = material

  return (
    <section className={styles.sheet} aria-label="Материалы преподавателя">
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
