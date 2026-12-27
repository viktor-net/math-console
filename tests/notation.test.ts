import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import katex from 'katex'
import { findNotation, sourceKey } from '../src/course/notation/search.ts'
import type { Source } from '../src/course/notation/types.ts'

function results(query: string, topic = '') {
  return findNotation(query, topic).flatMap((group) => group.rows)
}

test('Сверка записей', () => {
  const all = findNotation('')
  assert.deepEqual(findNotation('   '), all)
  assert.equal(new Set(all.map((g) => g.title)).size, all.length)
  for (const { title, rows, sources } of all) {
    assert.ok(rows.length && sources.length, title)
    assert.equal(new Set(rows.map(([s]) => s)).size, rows.length, title)
    for (const [symbol, read, meaning] of rows) {
      assert.ok(read.trim() && meaning.trim(), symbol)
      assert.doesNotThrow(
        () => katex.renderToString(symbol, { throwOnError: true, strict: false }),
        symbol,
      )
      assert.ok(
        results(symbol, title).some(([s]) => s === symbol),
        title + ' ' + symbol,
      )
    }
  }
})

test('Поиск по главам', () => {
  // У каждой главы свои примеры из лекции и из практикума, у последней только теория.
  const examples: [Source, string, RegExp][] = [
    [1, 'ρ(x,A)', /грань расстояний/],
    [1, 'A^*', /сопряжённ/],
    [1, 'm(x)', /максимум/],
    [2, 'B²−AC', /смешанного/],
    [2, 'T_n', /гармоник/],
    [2, '∂u/∂n', /Неймана/],
    [3, 'P(A|B)', /P\(B\) > 0/],
    [3, 'Bin', /независимых испытаниях/],
    [3, 'Φ(x)', /Лапласа/],
    [4, 'χ²кр', /квантиль/],
    [4, 'm_k', /момент/],
    [4, 'D_в', /делителем n/],
    [5, 'μ_i', /исключения/],
    [5, 'Eₖ', /5\/7/],
    [5, 'C=PM', /det P/],
    [5, 'СЛАУ', /Система линейных/],
    [5, 'θ', /0, …, 0/],
    [5, 'Θ', /нулевая матрица/],
    [5, '↑', /ведущий элемент/],
    [5, 'O(n³)', /затрат/],
    [6, 'МНК', /Метод наименьших квадратов/],
    [6, 'εₙ', /добавлении узла/],
    [6, 'αₖ', /коэффициенты Фурье/],
    [6, '∂Φ/∂Cᵢ', /параметрам/],
    [6, 'ξ', /промежуточн|узлы/],
    [6, 'T₅', /Чебышёва/],
    [6, 'N₄', /разности/],
    [7, 'm_1', /Ньютона/],
    [7, 'H_l', /ветвь|участок/],
    [7, 'φ(x)', /итерационн/],
    [8, 'τ', /длины/],
    [8, 'Φₙ', /предыдущих/],
    [8, 'M(u,v)', /касания/],
    [8, 'α', /гипотенуза/],
    [9, 'δ', /пробный множитель/],
    [9, 'σ', /ускорение/],
    [9, 'H_f', /вторых производных/],
    [9, 'V_max', /цилиндра/],
    [9, 'β_j', /Ривса/],
    [10, 'Φμ', /барьер/],
    [10, 'Ψᵣ', /штраф/],
    [10, 'Ψ(x,α)', /нарушение равенств/],
    [10, '⋃', /середину/],
    [10, 'δ', /отбора близких ограничений/],
    [10, 'W', /отходов/],
    [11, 'k₄', /наклона/],
    [11, 'O(h⁴)', /Рунге/],
    [11, 'α₁₂', /влияние второго/],
    [11, 'N_*', /равновесие/],
    [12, 'C(q)', /затраты/],
    [12, 'Uᵧ', /производные/],
    [12, 'p(t)', /зарплата/],
    [12, 'πP=π', /распределение/],
    ['exam', 'row_ptr', /указатели|CRS/],
    ['exam', 'G(k)', /Неймана/],
    ['exam', 'Re', /вязк/],
    ['exam', 'MPI', /сообщениями/],
    ['exam', 'O(h²)', /трапеций/],
  ]
  for (const [source, query, expected] of examples) {
    const found = results(query, sourceKey(source))
    assert.ok(
      found.some(([, , meaning]) => expected.test(meaning)),
      String(source) + ' ' + query,
    )
  }
  assert.deepEqual(results('лекция 10 Ψᵣ'), results('Ψᵣ', sourceKey(10)))
  assert.deepEqual(results('лекция 1 Ψᵣ'), [])
  assert.ok(results('лекция 1 P(A)').every(([, , m]) => m.includes('подмножеств')))
  assert.ok(results('лекция 3 P(A)').every(([, , m]) => !m.includes('подмножеств')))
  assert.deepEqual(results('χ²', 'Оптимизация'), [])
  assert.deepEqual(results('χ²', 'неизвестный раздел'), [])
})

test('Символы и индексы', () => {
  for (const [symbol, ...queries] of [
    ['χ²', 'chi2', 'χ^2', '\\chi^{2}', 'хи-квадрат', 'хи квадрат', 'хи²'],
    ['α₁₂', 'alpha12', 'α_12', '\\alpha_{12}'],
    ['Ψᵣ', 'Ψr', 'Psi_r', '\\Psi_{r}'],
    ['Aᵀ', 'A^T'],
    ['ℝ', '\\mathbb{R}', '\\mathbb R'],
    ['xᵢ⁽ᵏ⁾', 'x_i^{(k)}'],
    ['A∖B', 'A\\B', 'A \\setminus B'],
    ['∇f', '\\nabla f'],
    ['x̄', '\\bar{x}'],
  ]) {
    const symbols = results(symbol).map(([s]) => s)
    assert.ok(symbols.length, symbol)
    for (const q of queries)
      assert.deepEqual(
        results(q).map(([s]) => s),
        symbols,
        q,
      )
  }
  assert.deepEqual(
    results('A\\B').map(([s]) => s),
    ['A \\setminus B'],
  )
  assert.ok(results('ℝ').every(([s]) => /\\mathbb[\s{]*R/.test(s)))
  assert.equal(results('𝔼X').length, 1)
  assert.ok(results('P(B|A)').some(([, , m]) => m.includes('Байеса')))
  for (const [a, b] of [
    ['C²', 'C₂'],
    ['Φ(x)', 'φ(x)'],
    ['Π', 'π'],
    ['Uₓ', 'uₓ'],
  ]) {
    const first = results(a).map(([s]) => s)
    const second = results(b).map(([s]) => s)
    assert.ok(first.length && second.length, a + ' ' + b)
    assert.ok(
      first.every((s) => !second.includes(s)),
      a + ' ' + b,
    )
  }
  // Абсолютную и относительную ошибки объясняет общая строка с двумя знаками.
  const upper = results('Δ').map(([s]) => s)
  const lower = results('δ').map(([s]) => s)
  assert.deepEqual(
    upper.filter((s) => lower.includes(s)),
    ['\\Delta x,\\ \\delta x'],
  )
  assert.ok(upper.includes('\\Delta=B^2-AC'))
  assert.ok(lower.some((s) => s.includes('m\\mp\\delta')))
  assert.ok(results('ρ(A)', sourceKey(1)).some(([, , m]) => m.includes('спектра')))
  assert.ok(results('ρ(A)', sourceKey(5)).some(([, , m]) => m.includes('матрицы')))
})

test('Поиск по словам', () => {
  assert.deepEqual(results('ЧЕБЫШЕВА'), results('Чебышёва'))
  assert.ok(results('критерий Пирсона').some(([s]) => s.includes('\\chi')))
  assert.ok(results('предел').some(([s]) => s.includes('\\lim')))
  assert.ok(!results('предел').some(([s]) => s.includes('overset')))
  assert.ok(results('внешний штраф').some(([s]) => s.includes('\\Psi')))
  assert.ok(results('МНК').some(([, , m]) => m.includes('Метод наименьших квадратов')))
  assert.ok(results('СЛАУ').some(([, , m]) => m.includes('Система линейных')))
  assert.ok(results('VAR_SAMP').some(([s]) => s.includes('s^2')))
  assert.ok(!results('VAR_SAMP').some(([, , m]) => m.includes('делителем n и')))
  assert.ok(results('P(A)').some(([, , m]) => m.includes('подмножеств')))
  assert.ok(results('P(A)').some(([, , m]) => m.includes('равновозможных исходов')))
  assert.deepEqual(results('несуществующееслово'), [])
})

test('Знаки в исходных лекциях и заданиях', () => {
  // Греческие буквы и знаки из текста и формул DOCX после NFKC, для главы 5 — из PDF.
  // Срез фиксирует доступность знаков в поиске. Их смысл проверяют примеры по главам.
  const signs: Record<number, string> = {
    1: 'αβελμπρφ→∈∑∙∞∩≠≤≥',
    2: 'αβγηθλμξπρτ→∂∈∑∞∩≠≡≤≪',
    3: 'αημξπσχ→∈∑∞≠≤≥',
    4: 'ασχ→∑∞≠',
    5: 'ΔΘΣαβεθλμ↑→⇒∀∈∑−≠≤≥⋅',
    6: 'αβεπφχψω∂∈∏∑∞≈≠',
    7: 'αερφ→∈∞≠≤⊂',
    8: 'Φαδεπτ→∃∈≈≠≤≥⊂',
    9: 'αβγδερσ→∂∆∇∑∙≅≈≠≤≥⊂',
    10: 'Ψαδελμφω→∂∅∇∈∉∑∙∞≠≤≥⊂⋂⋃⋮',
    11: 'αβγδεηθμρτφ∂∈−≥≪',
    12: 'αβγστω→∂∃∈∑∞∼≠≤≥≻≽⊂',
  }
  for (const [chapter, symbols] of Object.entries(signs)) {
    for (const symbol of symbols) {
      assert.ok(
        results(symbol, sourceKey(Number(chapter))).length || results(symbol, sourceKey('base')).length,
        'Глава ' + chapter + ', знак ' + symbol,
      )
    }
  }
})

test('Знаки из конспектов', () => {
  const path = 'src/course/pages'
  const files = readdirSync(path).filter((name) => /^(L\d+|ExamRest)/.test(name) && /\.tsx?$/.test(name))
  assert.equal(files.length, 13)
  // Контролируем математические команды отдельно от макросов оформления и окружений KaTeX.
  const layout = new Set(
    'begin end left right big Bigl Bigr bigl bigr quad qquad allowbreak text textbf mathbf operatorname xrightarrow'.split(
      ' ',
    ),
  )
  const equivalents: Record<string, string> = {
    dfrac: 'frac',
    tfrac: 'frac',
    dots: 'ldots',
    prime: "'",
    iff: 'Leftrightarrow',
    longrightarrow: 'to',
    Longrightarrow: 'Rightarrow',
  }
  const symbols = results('')
    .map(([s]) => s)
    .join(' ')
  const declared = new Set(Array.from(symbols.matchAll(/\\([A-Za-z]+)/g), (m) => m[1]))
  for (const file of files) {
    const text = readFileSync(path + '/' + file, 'utf8')
    const expressions = file.endsWith('.tsx')
      ? Array.from(text.matchAll(/tex\x60([^\x60]+)\x60/g), (m) => m[1])
      : Array.from(text.matchAll(/\$([^$\n]+)\$|formula:\s*'([^']+)'/g), (m) => m[1] ?? m[2]).map((s) =>
          s.replaceAll('\\\\', '\\'),
        )
    assert.ok(expressions.length, file)
    for (const formula of expressions) {
      for (const [, op] of formula.matchAll(/\\\\|\\([a-zA-Z]+)/g)) {
        if (!op || layout.has(op)) continue
        const command = equivalents[op] ?? op
        assert.ok(command === "'" ? symbols.includes("'") : declared.has(command), file + ' ' + op)
      }
      for (const [name] of formula.matchAll(/\\operatorname\{[a-zA-Z]+\}/g)) {
        assert.ok(symbols.includes(name), file + ' ' + name)
      }
    }
  }
})
