import { formulaText } from './formulaText'

function formulaAt(node: Node) {
  return (node instanceof Element ? node : node.parentElement)?.closest('.katex')
}

export function copyFormulas(event: ClipboardEvent) {
  const selection = document.getSelection()
  const data = event.clipboardData
  if (!data || event.defaultPrevented || !selection || selection.isCollapsed) return
  if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]'))
    return

  // Границы могут попасть внутрь дроби или индекса. Расширяем только копию
  // диапазона, чтобы выделение на странице осталось на прежнем месте.
  const range = selection.getRangeAt(0).cloneRange()
  const start = formulaAt(range.startContainer)
  const end = formulaAt(range.endContainer)
  if (start) range.setStartBefore(start)
  if (end) range.setEndAfter(end)
  const fragment = range.cloneContents()
  const formulas = fragment.querySelectorAll('.katex')
  if (!formulas.length) return

  // Редакторы с форматированием предпочитают HTML и превращают курсив KaTeX
  // в звёздочки Markdown. Заменяем формулу текстом в обоих форматах.
  for (const formula of formulas) formula.replaceWith(formulaText(formula))
  const copy = document.createElement('div')
  copy.append(fragment)
  data.setData('text/html', copy.innerHTML)
  for (const block of copy.querySelectorAll('p, div, section, li, h1, h2, h3, h4, tr, br, pre')) {
    block.before('\n')
    block.after('\n')
  }
  for (const cell of copy.querySelectorAll('td + td, th + td, th + th')) cell.before('\t')
  data.setData('text/plain', copy.textContent.replace(/\n+/g, '\n').replace(/^\n|\n$/g, ''))
  event.preventDefault()
}
