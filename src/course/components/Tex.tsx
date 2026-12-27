import katex from 'katex'
import { useCallback, useMemo, useState } from 'react'
import { watchFormula } from './fitFormula'
import styles from './Tex.module.css'

export const tex = String.raw

function render(src: string, displayMode: boolean) {
  return katex.renderToString(src, {
    displayMode,
    throwOnError: false,
    strict: false,
    trust: false,
  })
}

/** Inline formula */
export function M({ children }: { children: string }) {
  const html = useMemo(() => render(children, false), [children])
  return (
    <span ref={watchFormula} className={styles.inline} dangerouslySetInnerHTML={{ __html: html }} />
  )
}

// В узкой колонке строки aligned можно переносить по знакам операций.
// Вложенные окружения, матрицы и системы уравнений сохраняем целиком.
function wrapRows(src: string) {
  const rows = /^\\begin\{aligned\}([\s\S]*)\\end\{aligned\}$/.exec(src.trim())?.[1]
  if (!rows || rows.includes('\\begin{') || rows.includes('\\&')) return
  return rows
    .replaceAll('\\\\', '\\\\[0.4em]')
    .replaceAll('&&', '\\\\ ')
    .replace(/,\s*(?:&|\\q?quad\b)/g, ',\\\\ ')
    .replaceAll('&', ' ')
    .replace(/\\q?quad\b/g, '\\allowbreak\\quad ')
}

/** Display (block) formula */
export function MB({ children, label }: { children: string; label?: string }) {
  const rows = useMemo(() => wrapRows(children), [children])
  const [narrow, setNarrow] = useState(false)
  const watchRows = useCallback((el: HTMLDivElement | null) => watchFormula(el, setNarrow), [])
  const source = narrow && rows ? rows : children
  const html = useMemo(() => render(source, true), [source])
  return (
    <div className={styles.block}>
      <div
        key={source}
        ref={rows ? watchRows : watchFormula}
        className={styles.formula}
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  )
}
