import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import katex from 'katex'
import { findNotation, sourceKey } from '../src/course/notation/search.ts'
import { kinds, type Source } from '../src/course/notation/types.ts'
import { exampleColumns } from '../src/course/notation/display.ts'

function results(query: string, topic = '') {
  return findNotation(query, topic).flatMap((group) => group.rows)
}

function examples(symbol: string, topic: string) {
  const [row] = results(symbol, topic)
  const extra = row?.[3]
  assert.ok(extra?.cs, symbol)
  return [extra, ...(extra.variants ?? [])]
}

test('Примеры всех глав', () => {
  const seen = new Set<string>()
  for (const { rows } of findNotation('')) {
    for (const [symbol, , , extra] of rows) {
      assert.ok(extra?.cs, symbol)
      const cases = [extra, ...(extra.variants ?? [])]
      assert.equal(new Set(cases.map((e) => e.cs)).size, cases.length, symbol)
      for (const e of cases) {
        seen.add(e.kind)
        assert.ok(Object.hasOwn(kinds, e.kind))
        assert.ok(e.cs.trim() && e.input.trim() && e.output.trim(), symbol)
        assert.equal(e.output === '—', e.cs.startsWith('//'), symbol)
        if (e.sql != null) assert.ok(e.sql.trim(), symbol)
        if (e.kind === 'analogy') assert.ok(e.note?.trim(), symbol)
      }
    }
  }
  assert.deepEqual(seen, new Set(['direct', 'implementation', 'analogy']))
  for (let i = 1; i <= 12; i++) {
    const rows = results('', sourceKey(i))
    assert.ok(
      rows.some(([, , , e]) => e?.cs && e.output !== '—'),
      String(i),
    )
    assert.ok(
      rows.some(([, , , e]) => e?.sql),
      String(i),
    )
  }
})

test('Операции над множествами', () => {
  const bySymbol = (s: string) => examples(s, 'Множества')
  assert.deepEqual(
    bySymbol('A⊆B').map((e) => e.cs),
    ['A.IsSubsetOf(B)'],
  )
  assert.deepEqual(
    bySymbol('B⊇A').map((e) => e.cs),
    ['B.IsSupersetOf(A)'],
  )
  assert.equal(bySymbol('A⊈B')[0].cs, '!A.IsSubsetOf(B)')
  assert.equal(bySymbol('A⊊B')[0].cs, 'A.IsProperSubsetOf(B)')
  assert.equal(bySymbol('A⊋B')[0].cs, 'A.IsProperSupersetOf(B)')
  assert.equal(
    bySymbol('A⊊B')[0].sql,
    'NOT EXISTS (TABLE a EXCEPT TABLE b) AND EXISTS (TABLE b EXCEPT TABLE a)',
  )
  assert.equal(bySymbol('U')[0].output, 'HashSet<T>')
  const [change, copy, xor] = bySymbol('A⊕B')
  assert.equal(change.cs, 'A.SymmetricExceptWith(B)')
  assert.equal(change.output, 'void')
  assert.match(change.note ?? '', /Изменяет A/)
  assert.equal(copy.cs, 'A.Except(B).Union(B.Except(A))')
  assert.equal(copy.output, 'IEnumerable<T>')
  assert.match(xor.cs, /A\.Contains\(x\) \^ B\.Contains\(x\)/)
  const [union, flattened] = bySymbol('⋃')
  const [intersection] = bySymbol('⋂')
  assert.match(union.cs, /sets\.Any/)
  assert.match(intersection.cs, /sets\.All/)
  assert.match(flattened.cs, /SelectMany.*ToHashSet/)
})

test('Логика и числовые примеры', () => {
  const logic = (s: string) => examples(s, 'Логика и кванторы')
  assert.equal(logic('∃!')[0].output, 'bool')
  assert.match(logic('по определению равносильно')[0].cs, /IsEven/)
  const [threshold] = logic('∃N')
  assert.equal(threshold.kind, 'analogy')
  assert.match(threshold.cs, /Any\(N => .*n > N.*\.All\(p\)/)
  assert.match(threshold.note ?? '', /пустом хвосте/)
  assert.equal(logic('∴')[0].output, '—')
  assert.deepEqual(
    logic('✓').map((e) => e.cs),
    ['Debug.Assert(ok);'],
  )
  assert.equal(logic('под фигурной скобкой')[0].cs, 'var z = x + y;')
  const signs = (s: string) => examples(s, 'Знаки и элементарные функции')
  assert.match(signs('≪')[0].note ?? '', /битовый сдвиг/)
  assert.equal(signs('≳')[0].cs, 'a >= b - eps')
  assert.equal(signs('±')[0].cs, '(a + b, a - b)')
  assert.equal(signs('∓')[0].cs, '((a + b, c - d), (a - b, c + d))')
  assert.equal(signs('a+b')[0].cs, 'a + b')
  const numbers = (s: string) => examples(s, 'Числа, индексы, суммы')
  assert.equal(numbers('сочетания')[0].cs, 'SpecialFunctions.Binomial(n, k)')
  assert.equal(numbers('мнимая единица')[0].cs, 'Complex.ImaginaryOne')
  assert.equal(numbers('a±bi').at(-1)?.cs, 'Complex.Conjugate(z)')
  assert.equal(numbers('5e-8')[1].output, 'double')
})

test('Стрелки и логические операции', () => {
  const topic = 'Логика и кванторы'
  assert.deepEqual(
    results('⟶', topic).map(([, read]) => read),
    ['икс стремится к а', 'эф отображает икс в игрек'],
  )
  for (const [sign, meaning, cs, output, sql] of [
    ['x→a', 'предела', 'Math.Abs(x - a) < eps', 'bool', 'ABS(x - a) < eps'],
    ['X→Y', 'Функция', 'x => x * x', 'Func<double, double>', 'x * x AS y'],
    ['⟹', 'Импликация', '!a || b', 'bool', 'NOT a OR b'],
    ['↔', 'равносильны', 'a == b', 'bool', 'a = b'],
    ['∧', 'Конъюнкция', 'a && b', 'bool', 'a AND b'],
    ['∨', 'Дизъюнкция', 'a || b', 'bool', 'a OR b'],
    ['¬', 'Отрицание', '!a', 'bool', 'NOT a'],
  ]) {
    const matches = results(sign, topic)
    assert.equal(matches.length, 1, sign)
    assert.ok(matches[0][2].includes(meaning), sign)
    assert.deepEqual(
      examples(sign, topic).map((e) => [e.cs, e.output, e.sql]),
      [[cs, output, sql]],
      sign,
    )
  }
})

test('Нотация по главам', () => {
  const common = findNotation('', '', 'base').flatMap((g) => g.rows)
  assert.deepEqual(common, results('', sourceKey('base')))
  for (let n = 1; n <= 12; n++) {
    const local = findNotation('', '', n).flatMap((g) => g.rows)
    assert.ok(local.length, String(n))
    assert.deepEqual(
      local,
      results('', sourceKey(n)).filter((row) => !common.includes(row)),
    )
  }
  assert.deepEqual(findNotation('∀', '', 1), [])
  assert.deepEqual(findNotation('Ψᵣ', '', 5), [])
  assert.deepEqual(findNotation('χ²', 'Оценки и проверка гипотез', 4), findNotation('χ²', '', 4))
  assert.ok(findNotation('Ψᵣ', '', 10).length)
  assert.ok(findNotation('A.IsProperSubsetOf(B)', 'Множества', 'base').length)
})

test('Разные понятия в словаре', () => {
  for (const [topic, query, reading, code] of [
    ['Знаки и элементарные функции', 'синус икс', 'синус икс', 'Math.Sin(x)'],
    ['Знаки и элементарные функции', 'косинус икс', 'косинус икс', 'Math.Cos(x)'],
    ['Знаки и элементарные функции', 'тангенс икс', 'тангенс икс', 'Math.Tan(x)'],
    ['Операторы и функционалы', 'X^*', 'икс со звёздочкой', 'g => g(0)'],
    [
      'Анализ и УрЧП',
      'граница области',
      'эс — граница области жэ',
      'Math.Abs(Math.Sqrt(x*x + y*y) - r) <= eps',
    ],
    ['Анализ и УрЧП', 'внешняя нормаль', 'внешняя нормаль эн', '(x / r, y / r)'],
    ['Гаусс, прогонка и итерации', 'r_k', 'эр с индексом ка', 'b - A * x  // MathNet'],
    ['Гаусс, прогонка и итерации', 'p_k', 'пэ с индексом ка', 'r + beta * prev  // MathNet'],
    ['Выборка и описательная статистика', 'медиана', 'медиана', 'xs.Median()'],
    ['Выборка и описательная статистика', 'VAR_SAMP', 'эс в квадрате', 'xs.Variance()'],
    ['Линейная алгебра', '‖x‖_2', 'евклидова норма икс', 'x.L2Norm()'],
    ['Оптимизация', 'f(x)→max', 'максимизировать эф', 'xs.Max(f)'],
    ['Ограничения, проекция и штрафы', 'φᵢ', 'фи с индексом и', 'Math.Pow(Math.Max(0, g), 2)'],
    ['Ограничения, проекция и штрафы', 'ωₗ', 'омега с индексом эль', 'h * h'],
    ['Экономические модели', 'C(q)', 'цэ от ку', 'q*q + 2*q + 5'],
    ['Вычислительный эксперимент', 'SIMD', 'симд', 'u + v'],
    ['Вычислительный эксперимент', 'PLINQ', 'пи-линк', 'xs.AsParallel().Select(x => x*x).ToArray()'],
  ]) {
    const [row] = results(query, topic)
    assert.equal(row?.[1], reading, query)
    assert.deepEqual(
      examples(query, topic).map((e) => e.cs),
      [code],
      query,
    )
    assert.ok(results(code, topic).includes(row), code)
  }
  const methods = 'Многомерный поиск'
  assert.match(examples('BFGS', methods)[0].cs, /bs\.OuterProduct\(bs\)/)
  assert.match(examples('DFP', methods)[0].cs, /hy\.OuterProduct\(hy\)/)
  assert.deepEqual(
    results('m_k', 'Выборка и описательная статистика'),
    results('νₖ', 'Выборка и описательная статистика'),
  )
})

test('Варианты одной операции', () => {
  assert.deepEqual(
    examples('⋃', 'Множества').map((e) => e.cs),
    ['U.Where(x => sets.Any(s => s.Contains(x)))', 'sets.SelectMany(s => s).ToHashSet()'],
  )
  assert.deepEqual(
    examples('⋂', 'Множества').map((e) => e.cs),
    ['U.Where(x => sets.All(s => s.Contains(x)))'],
  )
  assert.deepEqual(results('A÷B', 'Множества'), results('A⊕B', 'Множества'))
  for (const [symbol, logic, sets] of [
    ['A+B', 'a || b', 'A.Union(B)'],
    ['AB', 'a && b', 'A.Intersect(B)'],
    ['A-B', 'a && !b', 'A.Except(B)'],
  ]) {
    const row = results(symbol, 'Вероятность и статистика').find(([s]) => s === symbol)
    const example = row?.[3]
    assert.ok(example?.cs, symbol)
    assert.equal(example.cs, logic)
    assert.deepEqual(
      example.variants?.map((e) => e.cs),
      [sets],
    )
  }
})

test('Поиск по коду и типам', () => {
  assert.deepEqual(results('A.IsProperSubsetOf(B)'), results('A⊊B'))
  assert.deepEqual(results('IsProperSupersetOf'), results('A⊋B'))
  assert.deepEqual(results('x IN (SELECT x FROM a)'), results('x∈A', 'Множества'))
  assert.ok(results('All()', 'Множества').some(([s]) => s.includes('bigcap')))
  assert.ok(!results('Any()', 'Множества').some(([s]) => s.includes('times')))
  assert.ok(results('IEnumerable<T> xs, Func<T, bool> p').some(([s]) => s.includes('forall')))
  assert.ok(results('HashSet<T>').some(([s]) => s.includes('triangle')))
  assert.ok(results('Func<Func<double,double>,double>').some(([s]) => s.includes('X^*')))
  assert.ok(results('лекция 4 IEnumerable<int>').some(([s]) => s.includes('bar x')))
  assert.deepEqual(results('лекция 12 IsProperSubsetOf'), [])
  assert.ok(
    results('смысловая аналогия').every(
      ([, , , e]) => e?.cs && (e.kind === 'analogy' || e.variants?.some((v) => v.kind === 'analogy')),
    ),
  )
  assert.ok(results('прямой аналог').length)
  assert.deepEqual(results('p(a)'), [])
})

test('Поиск по скопированному примеру', () => {
  for (const { title, rows } of findNotation('')) {
    for (const row of rows) {
      const extra = row[3]
      if (!extra?.cs) continue
      for (const { cs, sql } of [extra, ...(extra.variants ?? [])]) {
        assert.ok(results(cs, title).includes(row), cs)
        if (sql) assert.ok(results(sql, title).includes(row), sql)
      }
    }
  }
})

test('Вход, операция и выход', () => {
  const [all] = examples('∀x', 'Логика и кванторы')
  assert.equal(all.cs, 'xs.All(p)')
  assert.equal(all.input, 'IEnumerable<T> xs')
  assert.equal(all.operation, 'Func<T, bool> p')
  assert.equal(all.output, 'bool')
  assert.equal(examples('√', 'Знаки и элементарные функции')[0].operation, undefined)
  assert.ok(results('Func<T,bool>').some(([s]) => s.includes('forall')))
  assert.ok(
    results('Func<Vector<double>,double>').some(
      ([, , , e]) => e?.cs && e.operation === 'Func<Vector<double>, double> f',
    ),
  )
  for (const [symbol, , , e] of results('')) {
    if (!e?.cs) continue
    for (const sample of [e, ...(e.variants ?? [])]) {
      assert.doesNotMatch(sample.input, /Func</, symbol)
      if (sample.operation) assert.match(sample.operation, /^Func<.*>((\[\])? \w+)$/, symbol)
    }
  }
})

test('Примеры и типы видны во всех разделах словаря', () => {
  for (const group of findNotation('')) {
    assert.deepEqual(exampleColumns(group), { code: true, types: true }, group.title)
  }
  const [filtered] = findNotation('A.IsProperSubsetOf(B)')
  assert.deepEqual(exampleColumns(filtered), { code: true, types: true })
})

test('У комментария без типов виден только пример', () => {
  const [comment] = findNotation('∴')
  assert.deepEqual(exampleColumns(comment), { code: true, types: false })
  assert.deepEqual(exampleColumns({ ...comment, rows: [] }), { code: false, types: false })
})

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

test('Три определения вероятности можно найти по полному и краткому названию', () => {
  const all = results('лекция 3 три определения вероятности')
  assert.equal(all.length, 3)
  for (const [kind, name, meaning] of [
    ['классическое', 'классическая', /равновозможных исходов/],
    ['статистическое', 'статистическая', /относительная частота/i],
    ['геометрическое', 'геометрическая', /отношению мер/],
  ] as const) {
    const matches = results(kind + ' определение вероятности', sourceKey(3))
    assert.equal(matches.length, 1, kind)
    assert.ok(all.includes(matches[0]))
    assert.match(matches[0][2], meaning)
    assert.deepEqual(results(name + ' вероятность', sourceKey(3)), matches)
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
    ['exam', '∂u/∂n', /Неймана/],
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
    ['exam', 'k₄', /наклона/],
    ['exam', 'O(h⁴)', /Рунге/],
    [11, 'α₁₂', /влияние второго/],
    [11, 'N_*', /равновесие/],
    [12, 'C(q)', /затраты/],
    [12, 'Uᵧ', /производная U по y/],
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

test('Обозначения самостоятельных разборов не привязаны к лекциям', () => {
  for (const [chapter, query] of [
    [2, 'условие Робена'],
    [3, 'корреляционная функция'],
    [4, 'доверительный интервал'],
    [5, 'Холецкого'],
    [6, 'сплайн'],
    [11, 'k₄'],
  ] as const) {
    assert.ok(results(query, sourceKey('exam')).length, query)
    assert.deepEqual(results(query, sourceKey(chapter)), [], query)
  }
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
  const upper = results('Δ').map(([s]) => s)
  const lower = results('δ').map(([s]) => s)
  assert.deepEqual(
    upper.filter((s) => lower.includes(s)),
    [],
  )
  assert.equal(examples('Δx', 'Вычислительный эксперимент')[0].cs, 'Math.Abs(xHat - x)')
  assert.equal(examples('δx', 'Вычислительный эксперимент')[0].cs, 'Math.Abs(xHat - x) / Math.Abs(x)')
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
