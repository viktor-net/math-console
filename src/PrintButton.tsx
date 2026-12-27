import { Button } from '@reon-iam/ui-kit/Button/Button'
import type { Mode } from './chapters'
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

export function PrintButton({ chapter }: { chapter: number | 'notation' }) {
  const dictionary = chapter === 'notation'
  const label = dictionary ? 'Печать словаря' : 'Печать всей главы'
  const file = dictionary ? 'notation' : `chapter-${chapter}`
  return (
    <Button
      type="button"
      variant="toolbar"
      className={dictionary ? styles.printBook : styles.chapterPrint}
      aria-label={label}
      title={
        dictionary
          ? 'Открыть PDF всего словаря с примерами и типами C# для печати'
          : `Открыть PDF главы ${chapter} со всеми вкладками и оригиналами материалов`
      }
      onClick={() => window.open(`./print/${file}.pdf`, '_blank', 'noopener')}
    >
      <PdfLabel>{label}</PdfLabel>
    </Button>
  )
}
