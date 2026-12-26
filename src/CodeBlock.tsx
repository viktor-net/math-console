import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '@reon-iam/ui-kit/Icon'
import { Select } from '@reon-iam/ui-kit/controls'
import s from './CodeBlock.module.css'

// Шапка и обратная связь при копировании адаптированы из CodeBlock консоли REON.
type Props = {
  lang: string
  title: ReactNode
  text: string
  start?: number
  languages?: string[]
  onLanguage?: (lang: string) => void
  children?: ReactNode
}
const copyFeedback = {
  idle: { icon: 'copy', message: '' },
  copied: { icon: 'check', message: 'Код скопирован' },
  failed: { icon: 'alert', message: 'Не удалось скопировать код' },
} as const

function Source({ text, start = 1 }: Pick<Props, 'text' | 'start'>) {
  return (
    <pre className={s.code} tabIndex={0}>
      <code>
        {text
          .trimEnd()
          .split('\n')
          .map((line, i) => (
            <span key={i} data-line={start + i}>
              {line
                .split(
                  /(\/\/.*|-- .*|'[^']*'|"[^"]*"|\b(?:export|import|from|type|const|let|if|else|for|while|return|function|throw|new|break|continue|bool|string|void|public|static|number|boolean|true|false|SELECT|WHERE|FROM|JOIN|WITH|AS|IN|GROUP BY|var|int|double)\b|\b\d+(?:\.\d+)?(?:e-?\d+)?\b)/g,
                )
                .map((token, j) =>
                  j % 2 ? (
                    <span
                      key={j}
                      className={
                        /^(\/\/|-- )/.test(token)
                          ? s.comment
                          : /^['"]/.test(token)
                            ? s.string
                            : /^\d/.test(token)
                              ? s.number
                              : s.keyword
                      }
                    >
                      {token}
                    </span>
                  ) : (
                    token
                  ),
                )}
              {'\n'}
            </span>
          ))}
      </code>
    </pre>
  )
}

export function CodeBlock({ lang, title, text, start, languages, onLanguage, children }: Props) {
  const [copyState, setCopyState] = useState<keyof typeof copyFeedback>('idle')
  const feedbackTimer = useRef<number | undefined>(undefined)
  const copyRequest = useRef(0)
  const feedback = copyFeedback[copyState]
  useEffect(() => {
    setCopyState('idle')
    return () => {
      copyRequest.current++
      window.clearTimeout(feedbackTimer.current)
    }
  }, [text])
  async function copy() {
    const request = ++copyRequest.current
    let result: 'copied' | 'failed'
    try {
      await navigator.clipboard.writeText(text)
      result = 'copied'
    } catch {
      result = 'failed'
    }
    if (request !== copyRequest.current) return
    window.clearTimeout(feedbackTimer.current)
    setCopyState(result)
    feedbackTimer.current = window.setTimeout(() => setCopyState('idle'), 2000)
  }

  return (
    <figure className={s.block}>
      <figcaption className={s.header}>
        {languages && languages.length > 1 ? (
          <Select
            aria-label="Язык примера"
            className={s.language}
            value={lang}
            onChange={(e) => onLanguage?.(e.currentTarget.value)}
          >
            {languages.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        ) : (
          <span className={s.format}>{lang}</span>
        )}
        <span className={s.title}>{title}</span>
        <span className={s.actions}>
          <button
            type="button"
            className={s.action}
            aria-label="Копировать целиком"
            title={feedback.message || 'Копировать код'}
            data-state={copyState}
            onClick={copy}
          >
            <Icon name={feedback.icon} size={16} />
          </button>
        </span>
        <span className={s.status} role="status">
          {feedback.message}
        </span>
      </figcaption>
      {children && <div className={s.description}>{children}</div>}
      <Source key={lang} text={text} start={start} />
    </figure>
  )
}
