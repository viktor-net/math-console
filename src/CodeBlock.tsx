import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '@reon-iam/ui-kit/Icon'
import { SegmentedControl } from '@reon-iam/ui-kit/controls'
import { Progressive } from './Progressive'
import s from './CodeBlock.module.css'

// Шапка и обратная связь при копировании адаптированы из CodeBlock консоли REON.
type Props = {
  lang: string
  title: ReactNode
  text: string
  start?: number
  languages?: string[]
  onLanguage?: (lang: string) => void
}
const copyFeedback = {
  idle: { icon: 'copy', message: '' },
  copied: { icon: 'check', message: 'Код скопирован' },
  failed: { icon: 'alert', message: 'Не удалось скопировать код' },
} as const

// В узкой колонке переносим длинные имена после точки, сохраняя исходный текст.
function wrapName(token: string) {
  if (!token.includes('.')) return token
  const parts = token.split(/(?<=\w\.)(?=[A-Za-z_])/)
  return parts.flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]))
}

function Source({ text, start = 1 }: Pick<Props, 'text' | 'start'>) {
  return (
    <pre className={s.code} tabIndex={0}>
      <code>
        <Progressive first={40} batch={60}>
          {text
            .trimEnd()
            .split('\n')
            .map((line, i) => (
              <SourceLine key={i} line={line} number={start + i} />
            ))}
        </Progressive>
      </code>
    </pre>
  )
}

function SourceLine({ line, number }: { line: string; number: number }) {
  return (
    <span data-line={number}>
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
            wrapName(token)
          ),
        )}
      {'\n'}
    </span>
  )
}

export function CodeBlock({ lang, title, text, start, languages, onLanguage }: Props) {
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
    <figure className={s.block} data-language={lang}>
      <figcaption className={s.header}>
        {languages && languages.length > 1 ? (
          <SegmentedControl
            ariaLabel="Язык примера"
            value={lang}
            options={languages.map((label) => ({ key: label, label }))}
            onChange={(value) => onLanguage?.(value)}
          />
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
      <Source key={lang} text={text} start={start} />
    </figure>
  )
}
