import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react'
import { hyphenateSync } from 'hyphen/ru'
import { bookMode } from './print/bookMode'

// Словарь браузера для русского языка есть не на всех устройствах.
// В DOM оставляем исходные буквы. Знак переноса рисует только CSS.
function words(text: string) {
  // С обеих сторон переноса оставляем хотя бы три буквы.
  const marked = text.replace(/[А-ЯЁа-яё][а-яё]{6,}/g, (word) =>
    hyphenateSync(word).replace(/^(.{1,2})\u00ad|\u00ad(?=.{1,2}$)/g, '$1'),
  )
  if (!marked.includes('\u00ad')) return text
  const parts = marked.split('\u00ad')
  const nodes: ReactNode[] = [parts[0]]
  for (let i = 1; i < parts.length; i++) {
    nodes.push(<span key={i} data-shy="" aria-hidden="true" />, parts[i])
  }
  return nodes
}

// Обрабатываем обычную разметку внутри абзацев. Компоненты формул, кода
// и элементов управления сами отвечают за своё содержимое.
export function prose(node: ReactNode): ReactNode {
  if (bookMode) return node
  if (typeof node === 'string') return words(node)
  if (Array.isArray(node)) return Children.map(node, prose)
  if (!isValidElement<{ children?: ReactNode }>(node)) return node
  const { type, props } = node
  if (
    type !== Fragment &&
    (typeof type !== 'string' || /^(pre|code|kbd|samp|svg|math|a|button|textarea)$/.test(type))
  )
    return node
  const children = prose(props.children)
  return children === props.children ? node : cloneElement(node, { children })
}
