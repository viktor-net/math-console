import katex from 'katex'
import { useMemo } from 'react'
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
  return <span className={styles.inline} dangerouslySetInnerHTML={{ __html: html }} />
}

/** Display (block) formula */
export function MB({ children, label }: { children: string; label?: string }) {
  const html = useMemo(() => render(children, true), [children])
  return (
    <div className={styles.block}>
      <div className={styles.formula} dangerouslySetInnerHTML={{ __html: html }} />
      {label && <span className={styles.label}>{label}</span>}
    </div>
  )
}
