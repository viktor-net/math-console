import { formulaText, selectedFormulaText } from './formulaText'

function formulaAt(node: Node) {
  return (node instanceof Element ? node : node.parentElement)?.closest('.katex')
}

export function copyFormulas(event: ClipboardEvent) {
  const selection = document.getSelection()
  const data = event.clipboardData
  if (!data || event.defaultPrevented || !selection || selection.isCollapsed) return
  if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]'))
    return

  // В копии сохраняем разметку обеих граничных формул для чтения индексов.
  // Какие знаки из них попали в выделение, определяем по исходному диапазону.
  const selected = selection.getRangeAt(0)
  const range = selected.cloneRange()
  const start = formulaAt(range.startContainer)
  const end = formulaAt(range.endContainer)
  if (start) range.setStartBefore(start)
  if (end) range.setEndAfter(end)
  const fragment = range.cloneContents()
  const formulas = fragment.querySelectorAll('.katex')
  const breaks = fragment.querySelectorAll('[data-shy]')
  if (!formulas.length && !breaks.length) return

  // Вставка с форматированием тоже должна сохранять слово целиком.
  breaks.forEach((mark) => mark.remove())

  // Редакторы с форматированием предпочитают HTML и превращают курсив KaTeX
  // в звёздочки Markdown. Заменяем формулу текстом в обоих форматах.
  fragment.querySelectorAll('[data-formula-copy]').forEach((button) => button.remove())
  formulas.forEach((formula, i) => {
    const boundary = (i === 0 && start) || (i === formulas.length - 1 && end)
    formula.replaceWith(boundary ? selectedFormulaText(boundary, selected) : formulaText(formula))
  })
  const copy = document.createElement('div')
  copy.append(fragment)
  data.setData('text/html', copy.innerHTML)
  if (!formulas.length) {
    data.setData('text/plain', selection.toString())
    event.preventDefault()
    return
  }
  for (const block of copy.querySelectorAll('p, div, section, li, h1, h2, h3, h4, tr, br, pre')) {
    block.before('\n')
    block.after('\n')
  }
  for (const cell of copy.querySelectorAll('td + td, th + td, th + th')) cell.before('\t')
  data.setData('text/plain', copy.textContent.replace(/\n+/g, '\n').replace(/^\n|\n$/g, ''))
  event.preventDefault()
}
