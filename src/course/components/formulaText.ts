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

function radical(degree?: string) {
  if (!degree || degree === '2') return '√'
  if (degree === '3') return '∛'
  if (degree === '4') return '∜'
  return index(degree, '^') + '√'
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
    case 'mroot':
      return radical(tag === 'mroot' ? first : undefined) + factor(node.children[0], base)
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

function clean(value: string) {
  return value
    .replace(/[\u200b\u2063]/g, '')
    .replace(/:\s+=/g, ' := ')
    .replace(/\s+/g, ' ')
    .replace(/([({\[]) /g, '$1')
    .replace(/ +([,;.)\]}])/g, '$1')
    .trim()
}

export function formulaText(katex: Element) {
  const math = katex.querySelector('semantics')?.firstElementChild
  if (!math) return katex.querySelector('.katex-html')?.textContent ?? katex.textContent ?? ''
  return clean(read(math))
}

// Границы мыши заданы в видимых узлах KaTeX. В скрытой копии MathML нет
// соответствующих позиций, а числитель и знаменатель идут в другом порядке.
function readSelection(node: Node, range: Range): string {
  if (!range.intersectsNode(node)) return ''
  if (node instanceof Text) {
    const from = range.startContainer === node ? range.startOffset : 0
    const to = range.endContainer === node ? range.endOffset : node.length
    return node.data.slice(from, to)
  }
  if (!(node instanceof Element)) return ''
  if (node.matches('.mspace')) return node.matches('.nobreak') ? '' : ' '
  if (node.matches('.vlist-s, svg')) return ''
  if (node.matches('.mtable')) {
    // В HTML таблица собрана по столбцам. Для вставки читаем выделенные ячейки по строкам.
    const columns = node.querySelectorAll(
      ':scope > [class*="col-align-"] > .vlist-t > .vlist-r:first-child > .vlist',
    )
    const rows: string[][] = []
    for (const column of columns) {
      Array.from(column.children).forEach((cell, i) => {
        const content = clean(readSelection(cell, range))
        if (content) (rows[i] ??= []).push(content)
      })
    }
    const separator = node.querySelector(':scope > .col-align-c') ? ', ' : ' '
    if (columns.length)
      return rows
        .filter(Boolean)
        .map((cells) => cells.join(separator))
        .join('; ')
  }
  if (node.matches('.sqrt')) {
    const degree = node.querySelector(':scope > .katex-root')
    const body = node.querySelector(':scope > .vlist-t')
    const sign = body?.querySelector('.hide-tail > svg')
    const power = degree ? clean(readSelection(degree, range)) : ''
    const value = body ? clean(readSelection(body, range)) : ''
    if (!value) return power
    if (!power && (!sign || !range.intersectsNode(sign))) return value
    return radical(power) + (value.includes(' ') ? '(' + value + ')' : value)
  }
  if (node.matches('.msupsub, .mfrac, .op-limits, .katex-accent')) {
    const stack = node.querySelector(':scope > .vlist-t')
    const layers = stack?.querySelector(':scope > .vlist-r > .vlist')?.children
    if (layers) {
      const parts = Array.from(layers, (layer) => clean(readSelection(layer, range)))
      if (node.matches('.mfrac')) {
        const [bottom, , top] = parts
        if (!top || !bottom) return top || bottom || ''
        const group = (s: string) => (/[ +−/]/.test(s) ? '(' + s + ')' : s)
        return group(top) + '/' + group(bottom)
      }
      if (node.matches('.katex-accent')) return parts[0] + (accents[parts[1]] ?? parts[1] ?? '')
      // KaTeX размещает нижний индекс первым, затем основной знак и верхний индекс.
      const limits = node.matches('.op-limits')
      const hasSub = limits
        ? !!layers[0].querySelector('.katex-sizing')
        : stack?.classList.contains('vlist-t2')
      const sub = hasSub ? parts.shift() : undefined
      const base = limits ? parts.shift() : ''
      return (base ?? '') + index(sub, '_') + index(parts[0], '^')
    }
  }
  const text = Array.from(node.childNodes, (child) => readSelection(child, range)).join('')
  if (node.matches('.mathbb')) return doubleStruck.get(text) ?? text
  // В строчных дробях KaTeX опускает пробелы по обе стороны операции.
  if (node.matches('.mbin, .mrel') && (operators.test(text) || /^[+−±∓]$/.test(text)))
    return ' ' + text + ' '
  return text
}

export function selectedFormulaText(katex: Element, range: Range) {
  const html = katex.querySelector('.katex-html')
  if (!html || !range.intersectsNode(html)) return ''
  const part = document.createRange()
  part.selectNodeContents(html)
  if (html.contains(range.startContainer)) part.setStart(range.startContainer, range.startOffset)
  if (html.contains(range.endContainer)) part.setEnd(range.endContainer, range.endOffset)
  // При выделении всей видимой формулы используем тот же текст, что и у кнопки.
  if (clean(part.toString()) === clean(html.textContent)) return formulaText(katex)
  // В HTML знак «не равно» может состоять из двух наложенных глифов.
  return clean(readSelection(html, part).replace(/\ue020\s*=/g, '≠'))
}
