import { useRef, useState, type ReactNode } from 'react'
import { Check, Copy, Download, Maximize2, Minimize2 } from 'lucide-react'
import s from './CodeBlock.module.css'

type Props = { lang: string; title: ReactNode; filename: string; text: string; start?: number }

function Source({ text, start = 1 }: Pick<Props, 'text' | 'start'>) {
  return (
    <pre tabIndex={0}>
      <code>
        {text
          .trimEnd()
          .split('\n')
          .map((line, i) => (
            <span key={i} data-line={start + i}>
              {line
                .split(
                  /(\/\/.*|-- .*|'[^']*'|"[^"]*"|\b(?:export|import|from|type|const|let|if|else|for|while|return|function|throw|new|break|continue|number|boolean|true|false|SELECT|WHERE|FROM|JOIN|WITH|AS|IN|GROUP BY|var|int|double)\b|\b\d+(?:\.\d+)?(?:e-?\d+)?\b)/g,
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

export function CodeBlock(props: Props) {
  const { text, lang, filename, title } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const [big, setBig] = useState(false)
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(text)
      setMessage('Скопировано')
    } catch {
      const selection = window.getSelection()
      const element = dialog.current?.parentElement?.querySelector(big ? 'dialog pre' : 'pre')
      if (element && selection) {
        selection.removeAllRanges()
        selection.selectAllChildren(element)
        setMessage('Нажмите Ctrl+C')
      } else setMessage('Копирование недоступно')
    }
    window.setTimeout(() => {
      setMessage('')
      setCopied('')
    }, 2100)
  }
  const header = (expanded: boolean) => (
    <div className={s.head}>
      <span className={s.lang}>{lang}</span>
      <strong>{title}</strong>
      <div className={s.tools}>
        <button type="button" onClick={copy} title="Копировать целиком" aria-label="Копировать целиком">
          {copied === text ? <Check /> : <Copy />}
        </button>
        <a
          title="Скачать"
          aria-label="Скачать"
          href={
            'data:' +
            (lang === 'JSON' ? 'application/json' : 'text/plain') +
            ';charset=utf-8,' +
            encodeURIComponent(text)
          }
          download={filename}
        >
          <Download />
        </a>
        {expanded ? (
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            title="Свернуть"
            aria-label="Свернуть"
          >
            <Minimize2 />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setBig(true)
              dialog.current?.showModal()
            }}
            title="На весь экран"
            aria-label="На весь экран"
          >
            <Maximize2 />
          </button>
        )}
        <span role="status">{message}</span>
      </div>
    </div>
  )
  return (
    <div className={s.block}>
      {header(false)}
      <Source {...props} />
      <dialog ref={dialog} onClose={() => setBig(false)} className={s.full} aria-label={filename}>
        {big && (
          <>
            {header(true)}
            <Source {...props} />
          </>
        )}
      </dialog>
    </div>
  )
}
