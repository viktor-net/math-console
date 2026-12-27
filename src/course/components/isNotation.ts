// В MathML буква и команда вроде \alpha или \mathbb{R} дают по одному знаку.
// Пробелы и невидимый знак применения функции KaTeX пишет отдельными узлами.
function tokens(row: Element) {
  return Array.from(row.children).filter(
    (node) => node.localName !== 'mspace' && !/^[\s\u2061\u2063]*$/.test(node.textContent),
  )
}

// Простой индекс входит в обозначение (x_j, u_{xxt}). В x_{i+1} уже есть действие.
function isIndex(node: Element): boolean {
  if (node.localName === 'mrow') return tokens(node).every(isIndex)
  return /^(mi|mn|mtext)$/.test(node.localName) || node.textContent === '∗'
}

function isSymbol(node: Element): boolean {
  const [base, sub, sup] = node.children
  switch (node.localName) {
    case 'mi':
    case 'mn':
    case 'mo':
      return true
    case 'mtext':
      return Array.from(node.textContent.trim()).length === 1
    case 'mrow': {
      const parts = tokens(node)
      return parts.length === 1 && isSymbol(parts[0])
    }
    case 'mover':
      return node.hasAttribute('accent') && isSymbol(base)
    case 'msub':
      return isSymbol(base) && isIndex(sub)
    case 'msup':
    case 'msubsup':
      return isSymbol(base) && (!sup || isIndex(sub)) && /^(?:′+|∗)$/.test((sup ?? sub).textContent)
    default:
      return false
  }
}

export function isNotation(output: Element) {
  const row = output.querySelector('semantics > mrow')
  if (!row) return false
  const parts = tokens(row)
  if (parts.length > 1 && /^[.,;:–—]$/.test(parts.at(-1)!.textContent)) parts.pop()
  if (parts.length === 2 && /^[+−]$/.test(parts[0].textContent))
    return parts[1].localName === 'mn' || parts[1].textContent === '∞'
  // Перечень «x, y» отличаем от произведения «xy» и вызова «f(x)».
  return (
    parts.length % 2 === 1 &&
    parts.every((node, i) => (i % 2 === 0 ? isSymbol(node) : node.getAttribute('separator') === 'true'))
  )
}
