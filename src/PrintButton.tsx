import { Button } from '@reon-iam/ui-kit/Button/Button'
import type { Mode } from './chapters'
import type { ReviewChapter } from './course/reviews'
import styles from './App.module.css'

export function PdfLabel({ children }: { children: string }) {
  return (
    <span className={styles.fileLabel}>
      <span className={styles.fileTag} aria-hidden="true">
        PDF
      </span>
      <span>{children}</span>
    </span>
  )
}

const printLabels = {
  theory: 'Печать теории',
  solution: 'Печать решения',
  lab: 'Печать расчёта',
  code: 'Печать кода',
  notation: 'Печать нотации',
}

export function PrintTabButton({ mode }: { mode: Exclude<Mode, 'sources'> }) {
  return (
    <Button
      type="button"
      variant="toolbar"
      className={styles.action}
      title="Напечатать только эту вкладку или сохранить её в PDF через окно печати"
      onClick={() => window.print()}
    >
      <PdfLabel>{printLabels[mode]}</PdfLabel>
    </Button>
  )
}

export function PrintButton({ chapter }: { chapter: number | 'notation' | ReviewChapter }) {
  const dictionary = chapter === 'notation'
  const label = dictionary ? 'Печать словаря' : 'Печать всей главы'
  const file = dictionary
    ? 'notation'
    : typeof chapter === 'number'
      ? 'chapter-' + chapter
      : 'review-' + chapter.key
  return (
    <Button
      type="button"
      variant="toolbar"
      className={styles.action}
      aria-label={label}
      title={
        dictionary
          ? 'Открыть PDF всего словаря с примерами и типами C# для печати'
          : typeof chapter === 'number'
            ? `Открыть PDF главы ${chapter} со всеми вкладками и оригиналами материалов`
            : `Открыть PDF главы «${chapter.title}» с решениями, обозначениями и листами`
      }
      onClick={() => window.open(`./print/${file}.pdf`, '_blank', 'noopener')}
    >
      <PdfLabel>{label}</PdfLabel>
    </Button>
  )
}
