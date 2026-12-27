// В KaTeX порядок символов в видимом HTML зависит от вёрстки. В MathML
// основания, индексы и части дроби уже разделены и идут в порядке чтения.
const alphabet = (glyphs: string) => new Map(Array.from(glyphs, (c) => [c.normalize('NFKC'), c]))
const upper = alphabet('⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ᴬᴮᴰᴱᴳᴴᴵᴶᴷᴸᴹᴺᴼᴾᴿᵀᵁⱽᵂᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖʳˢᵗᵘᵛʷˣʸᶻᵅᵝᵞᵟᵋᶿᵠᵡ')
const lower = alphabet('₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓᵦᵧᵨᵩᵪ')
const doubleStruck = alphabet('𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫')
const accents: Record<string, string> = {
  ˉ: '\u0304',
  '‾': '\u0305',
  '˙': '\u0307',
  '^': '\u0302',
  '~': '\u0303',
  '\u20d7': '\u20d7',
}

function index(value: string | undefined, position: '_' | '^') {
  if (!value) return ''
  if (position === '^' && /^′+$/.test(value)) return value.replaceAll('′′′', '‴').replaceAll('′′', '″')
  const letters = position === '^' ? upper : lower
  const chars = Array.from(value.replace(/\s/g, ''))
  if (chars.every((c) => letters.has(c))) return chars.map((c) => letters.get(c)).join('')
  // Не смешиваем обычные буквы с индексом, если в Unicode нет хотя бы одного знака.
  const grouped = value.startsWith('(') && value.endsWith(')')
  return position + (chars.length === 1 || grouped ? value : '(' + value + ')')
}

function factor(node: Element, value: string) {
  if (node.localName === 'mstyle') return factor(node.children[0], value)
  return node.localName === 'mfrac' || (node.localName === 'mrow' && node.children.length > 1)
    ? '(' + value + ')'
    : value
}

function table(node: Element) {
  const matrix = node.getAttribute('columnalign')?.startsWith('center')
  const lines = node.getAttribute('columnlines')?.split(' ')
  const rows = Array.from(node.children, (row) => {
    const cells = Array.from(row.children, (cell) => read(cell).trim() || (matrix ? '□' : ''))
    return cells
      .map((cell, i) => {
        if (!i) return cell
        if (lines?.[i - 1] === 'solid') return ' | ' + cell
        return (matrix ? ', ' : ' ') + cell
      })
      .join('')
      .trim()
      .replace(/^,\s*/, '')
  })
  return rows
    .map((row, i) => (i === rows.length - 1 || /[.;]$/.test(row) ? row : row.replace(/,$/, '') + ';'))
    .join(' ')
}

const operators = /^[=<>≥≤≠≈≡≅∼≪≫≲≳≻⪰⊥∈∉⊂⊃⊆⊇⊈⊊⊋∩∪∖⊕∧∨→↑↓↔⇒⇔⟶⟹⟺×÷·]$/

// В строке 3/4x² можно прочесть как 3/(4x²). Ставим скобки у дроби,
// которая на листе примыкает к другому множителю.
function fraction(node: Element, numerator: string, denominator: string) {
  const value = factor(node.children[0], numerator) + '/' + factor(node.children[1], denominator)
  const outer = node.parentElement?.localName === 'mstyle' ? node.parentElement : node
  const before = outer.previousElementSibling
  const after = outer.nextElementSibling
  const product = (el: Element | null) =>
    el &&
    /^(mi|mn|msub|msup|msubsup|mfrac|mrow|msqrt|mroot|mstyle)$/.test(el.localName) &&
    !/^[./]$/.test(el.textContent ?? '')
  if (
    outer.parentElement?.localName === 'mrow' &&
    (product(before) || product(after) || after?.textContent === '(' || before?.textContent === ')')
  )
    return '(' + value + ')'
  return value
}

function read(node: Element): string {
  const tag = node.localName
  if (tag === 'mspace') {
    // В узкой колонке KaTeX может представить строки системы без таблицы.
    if (node.getAttribute('linebreak') === 'newline') {
      const prev = node.previousElementSibling?.textContent?.trim()
      return prev && !/[.,;:]$/.test(prev) ? '; ' : ' '
    }
    return parseFloat(node.getAttribute('width') ?? '') > 0 ? ' ' : ''
  }
  if (tag === 'mtable') return table(node)
  if (!node.children.length) {
    const text = node.textContent ?? ''
    const variant = node.getAttribute('mathvariant')
    if (variant === 'double-struck') return doubleStruck.get(text) ?? text
    if (variant === 'script' && text === 'L') return 'ℒ'
    if (tag === 'mi' && text.length > 1) return ' ' + text
    if (text.endsWith('\u2063')) return ''
    if (text === '\u2061') return node.nextElementSibling?.textContent === '(' ? '' : ' '
    if (text === '∥') return '‖'
    if (text === '∣') return tag === 'mo' && !node.hasAttribute('fence') ? ' | ' : '|'
    if (text === '⋅' || text === '∙') return ' · '
    if (tag === 'mo') {
      if (/^[∑∫∏⋃⋂]$/.test(text)) return ' ' + text + ' '
      if (operators.test(text)) return ' ' + text + ' '
      if (/^[,;:]$/.test(text)) return text + ' '
      if (/^[+−±∓]$/.test(text)) {
        const prev = node.previousElementSibling?.textContent?.trim()
        if (prev && !operators.test(prev) && !/^[([{,;:⋅/]$/.test(prev)) return ' ' + text + ' '
      }
    }
    return text
  }

  const parts = Array.from(node.children, read)
  const [base, first, second] = parts.map((value) => value.trim())
  switch (tag) {
    case 'mfrac':
      if (node.getAttribute('linethickness') === '0px') return 'binom(' + base + ', ' + first + ')'
      return fraction(node, base, first)
    case 'msqrt':
    case 'mroot': {
      const sign =
        tag === 'msqrt' ? '√' : first === '3' ? '∛' : first === '4' ? '∜' : index(first, '^') + '√'
      return sign + factor(node.children[0], base)
    }
    case 'mover':
      if (node.hasAttribute('accent') && accents[first]) {
        return Array.from(base, (c) => (c === ' ' ? c : c + accents[first])).join('')
      }
      return ' ' + base + index(first, '^') + ' '
    case 'munder':
    case 'msub':
    case 'msup':
    case 'msubsup':
    case 'munderover': {
      if (first === '⏟') return '(' + base + ')⏟'
      const sub = tag === 'msup' ? '' : index(first, '_')
      const sup = index(tag === 'msup' ? first : second, '^')
      if (node.children[0].localName === 'mfrac') return '(' + base + ')' + sub + sup
      const gap = /^[∑∏∫⋃⋂→]$/.test(base) || /^[a-zA-Z]{2,}$/.test(base)
      const separate =
        /^[_^].$/u.test(sup || sub) && /^\p{L}/u.test(node.nextElementSibling?.textContent ?? '')
      return (gap ? ' ' : '') + base + sub + sup + (gap || separate ? ' ' : '')
    }
    case 'mrow':
      if (node.children[1]?.getAttribute('linethickness') === '0px') return ' ' + first + ' '
      if (base === '{' && node.children[1]?.localName === 'mtable' && !second) return '{' + first + '}'
  }
  return parts.join('')
}

export function formulaText(katex: Element) {
  const math = katex.querySelector('semantics')?.firstElementChild
  if (!math) return katex.querySelector('.katex-html')?.textContent ?? katex.textContent ?? ''
  return read(math)
    .replace(/[\u200b\u2063]/g, '')
    .replace(/:\s+=/g, ' := ')
    .replace(/\s+/g, ' ')
    .replace(/([({\[]) /g, '$1')
    .replace(/ +([,;.)\]}])/g, '$1')
    .trim()
}
