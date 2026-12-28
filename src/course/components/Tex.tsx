import katex from 'katex'
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { Icon } from '@reon-iam/ui-kit/Icon'
import { bookMode } from '../../print/bookMode'
import { formulaText } from './formulaText'
import { isNotation } from './isNotation'
import { watchFormula } from './fitFormula'
import styles from './Tex.module.css'

export const tex = String.raw

// Вкладки часто содержат одни и те же обозначения. Сохраняем исходную
// разметку без DOM-узлов и без масштаба, зависящего от ширины колонки.
const cache = new Map<string, { html: string; notation: boolean }>()
const cacheLimit = 1024

function render(src: string, displayMode: boolean) {
  const options = {
    displayMode,
    throwOnError: false,
    strict: false,
    trust: false,
  } as const
  if (bookMode) return { html: katex.renderToString(src, options), notation: false }
  const key = (displayMode ? 'block:' : 'inline:') + src
  const cached = cache.get(key)
  if (cached) return cached
  const output = document.createElement('span')
  katex.render(src, output, options)
  const result = { html: output.innerHTML, notation: isNotation(output) }
  if (cache.size >= cacheLimit) cache.delete(cache.keys().next().value!)
  cache.set(key, result)
  return result
}

function CopyFormula() {
  const [state, setState] = useState<'copy' | 'check' | 'alert'>('copy')
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget
    const formula = button.nextElementSibling?.querySelector('.katex')
    if (!formula) return
    try {
      await navigator.clipboard.writeText(formulaText(formula))
      setState('check')
    } catch {
      setState('alert')
    }
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('copy'), 1800)
  }

  const label = {
    copy: 'Копировать формулу целиком',
    check: 'Формула скопирована',
    alert: 'Не удалось скопировать формулу',
  }[state]
  return (
    <button
      type="button"
      className={styles.copy}
      data-formula-copy={state}
      title={label}
      aria-label={label}
      onClick={copy}
    >
      <Icon name={state} size={16} />
    </button>
  )
}

/** Inline formula */
export function M({ children, asNotation }: { children: string; asNotation?: boolean }) {
  const { html, notation: detected } = useMemo(() => render(children, false), [children])
  const notation = asNotation || detected
  const formula = (
    <span ref={watchFormula} className={styles.inline} dangerouslySetInnerHTML={{ __html: html }} />
  )
  if (bookMode) return formula
  return (
    <span className={styles.inText} data-notation={notation || undefined}>
      {!notation && <CopyFormula />}
      {formula}
    </span>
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
  const { html, notation } = useMemo(() => render(source, true), [source])
  const formula = (
    <div
      key={source}
      ref={rows ? watchRows : watchFormula}
      className={styles.formula}
      data-notation={notation || undefined}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
  return (
    <div className={styles.block}>
      {bookMode || notation ? (
        formula
      ) : (
        <div className={styles.line}>
          <CopyFormula />
          {formula}
        </div>
      )}
      {label && <span className={styles.label}>{label}</span>}
    </div>
  )
}
