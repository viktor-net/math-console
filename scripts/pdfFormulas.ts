import {
  decodePDFRawStream,
  PDFDict,
  PDFHexString,
  PDFName,
  PDFRawStream,
  type PDFDocument,
  type PDFRef,
} from 'pdf-lib'

type Formula = { text: string; color: number[]; width: number }
type Drawing = { at: number; commands: string[] }

// Chromium печатает степень, основание и знаменатель разными текстовыми
// объектами. Один глиф Type 3 сохраняет их исходные векторные команды.
// ActualText задаёт копируемую строку, ToUnicode нужен другим читателям PDF.
function unicodeMap(rows: string[]) {
  return `/CIDInit /ProcSet findresource begin
12 dict begin
begincmap
/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def
/CMapName /Math-UCS def
/CMapType 2 def
1 begincodespacerange
<00> <FF>
endcodespacerange
${rows.length} beginbfchar
${rows.join('\n')}
endbfchar
endcmap
CMapName currentdict /CMap defineresource pop
end
end`
}

function ink({ color }: Formula) {
  const rgb = color.map((n) => (n / 255).toFixed(4)).join(' ')
  return `${rgb} RG ${rgb} rg`
}

// Обрабатываем только потоки Chromium из шаблона книги. Вложенные документы
// преподавателя и листы решений сюда не попадают.
export function pdfFormulas(pdf: PDFDocument, formulas: Formula[]) {
  if (!formulas.length) return
  const ctx = pdf.context
  const seen = new Set<number>()
  for (const page of pdf.getPages()) {
    const stream = page.node.Contents()
    if (!(stream instanceof PDFRawStream))
      throw Error('В печатном шаблоне ожидался один поток на страницу')
    const source = Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1')
    const parts = source.split(/^((?:[\d.]+ ){3}RG [\d. ]+ rg|BT\n[\s\S]*?^ET)$/gm)
    const drawings = new Map<number, Drawing>()
    let id = -1
    for (let i = 1; i < parts.length; i += 2) {
      const op = parts[i]
      if (op.endsWith(' rg')) {
        const [r, g, b] = op.split(' ').map((x) => Math.round(Number(x) * 255))
        id = r === 1 ? (g - 100) * 256 + b : -1
        if (formulas[id]) parts[i] = ink(formulas[id])
      } else if (formulas[id] && op.includes(' Tj')) {
        // В одной формуле между текстовыми объектами могут находиться
        // чертежи SVG. Оставляем их на месте вместе с их преобразованиями.
        if (!drawings.has(id)) drawings.set(id, { at: i, commands: [] })
        drawings.get(id)!.commands.push(op)
        parts[i] = ''
      }
    }

    if (drawings.size > 255) throw Error('Исчерпаны однобайтовые коды шрифта формул')
    if (drawings.size) {
      const fonts = page.node.Resources()!.lookup(PDFName.of('Font'), PDFDict)
      const glyphs: Record<string, PDFRef> = {}
      const widths: number[] = []
      const unicode: string[] = []
      for (const [i, { at, commands }] of drawings) {
        seen.add(i)
        const { text, width } = formulas[i]
        const body = commands.join('\n')
        // Переводим координаты в единицы шрифта. Границы выделения у
        // короткого индекса и у многострочной системы должны различаться.
        const points = [...body.matchAll(/([\d.]+) Tf\n1 0 0 -1 ([-\d.]+) ([-\d.]+) Tm/g)]
        if (!points.length || !(width > 0)) throw Error('Нет размеров формулы ' + text)
        const x = Math.min(...points.map((p) => Number(p[2])))
        const top = Math.min(...points.map((p) => Number(p[3]) - Number(p[1]) * 0.8))
        const bottom = Math.max(...points.map((p) => Number(p[3]) + Number(p[1]) * 0.2))
        const height = bottom - top
        const y = top + height * 0.8
        const scale = 1000 / height
        const code = widths.push(width * scale)
        const hex = code.toString(16).padStart(2, '0')
        const label = PDFHexString.fromText(text)
        const matrix = [scale, 0, 0, -scale, -x * scale, y * scale].map((n) => n.toFixed(7)).join(' ')
        const draw = `${width * scale} 0 d0\n${matrix} cm\n${ink(formulas[i])}\n${body}\n`
        glyphs['m' + code] = ctx.register(ctx.flateStream(draw))
        unicode.push(`<${hex}> <${label.asString().slice(4)}>`)
        parts[at] =
          `/Span << /ActualText ${label} >> BDC\nBT\n/Math ${height} Tf\n1 0 0 -1 ${x} ${y} Tm\n<${hex}> Tj\nET\nEMC`
      }
      const font = ctx.obj({
        Type: 'Font',
        Subtype: 'Type3',
        FontMatrix: [0.001, 0, 0, 0.001, 0, 0],
        FontBBox: [0, -200, Math.max(...widths), 800],
        Resources: { Font: fonts.clone() },
        Encoding: { Type: 'Encoding', Differences: [1, ...Object.keys(glyphs)] },
        FirstChar: 1,
        LastChar: widths.length,
        Widths: widths,
        CharProcs: glyphs,
        ToUnicode: ctx.register(ctx.flateStream(unicodeMap(unicode))),
      })
      fonts.set(PDFName.of('Math'), ctx.register(font))
    }
    ctx.assign(ctx.getObjectRef(stream)!, ctx.flateStream(Buffer.from(parts.join(''), 'latin1')))
  }
  if (seen.size !== formulas.length) throw Error('Не все формулы найдены в печатной версии')
}
