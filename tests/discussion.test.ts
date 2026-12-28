import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import {
  bySource,
  comparison,
  discussionText,
  documents,
  filterQuestions,
  kinds,
  locationLabel,
  originalClips,
  questions,
  variantCount,
  versions,
} from '../src/discussion/catalog.ts'

const all = {
  source: '',
  kind: '',
  web: '',
  view: 'all',
  focus: '',
  query: '',
}
test('Предметные вопросы и ссылки на материалы', () => {
  assert.equal(documents.length, 26)
  // Наличие исходника не означает, что из него нужно выбрать замечание.
  for (let i = 1; i <= 12; i++) assert.ok(bySource.has('l' + i))
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
  assert.equal(new Set(questions.map((q) => q.question)).size, questions.length)
  const limits = new Map<string, number>()
  for (const entry of questions) {
    assert.ok(bySource.has(entry.source), entry.id)
    const doc = bySource.get(entry.source)!.material
    assert.ok(entry.page >= 1 && entry.page <= doc.pages, entry.id)
    assert.ok(entry.kind in kinds && entry.web in versions, entry.id)
    assert.ok(
      entry.place.trim() &&
        entry.statement.trim() &&
        entry.reason.trim() &&
        entry.question.endsWith('?'),
      entry.id,
    )
    assert.equal(entry.blocks.length === 0, entry.web === 'Н', entry.id)
    if (!entry.blocks.length) continue
    if (!limits.has(doc.file)) {
      const path = 'src/course/sources/' + doc.file.replace('.pdf', '.json')
      limits.set(doc.file, JSON.parse(readFileSync(path, 'utf8')).length)
    }
    for (const n of entry.blocks)
      assert.ok(Number.isInteger(n) && n >= 1 && n <= limits.get(doc.file)!, entry.id)
  }
})
test('Спорные прочтения знаков и замечания об оформлении исключены из выдачи и копирования', () => {
  const text = discussionText(questions)
  assert.doesNotMatch(text, /орфограф|пунктуац|библиограф|косая черта|лишн[а-я]+ пробел/iu)
  for (const q of questions) assert.doesNotMatch(q.place, /запят/iu)
  assert.doesNotMatch(text, /\|\|f gll|[вВ]ы ошиблись|[оО]шибка преподавателя/u)
  assert.deepEqual(new Set(questions.map((entry) => entry.kind)), new Set(Object.keys(kinds)))
  for (const focus of ['l1-33', 'l12-18', 'p3-09', 'p10-03', 'book-27']) {
    assert.deepEqual(filterQuestions({ ...all, focus }), [])
  }
  const formula = filterQuestions({ ...all, kind: 'Ф' })
  assert.ok(formula.some((q) => q.id === 'l10-27' && q.reason.includes('0,16 + 0,04 = 0,20')))
  assert.ok(formula.every((q) => q.kind === 'Ф'))
})
test('Вопрос о коммутативности содержит обе записи и выделяет замену знака', () => {
  const found = filterQuestions({ ...all, query: 'коммутативн ⊃', kind: 'З', web: 'И' })
  assert.deepEqual(
    found.map((q) => q.id),
    ['l1-04'],
  )
  const [law] = found
  assert.match(law.question, /A ∩ B = B ⊃ A.*A ∩ B = B ∩ A\?$/)
  assert.deepEqual(comparison(law), [
    { label: 'Было', parts: ['A ∩ B = B ', '⊃', ' A'] },
    { label: 'В веб-версии', parts: ['A ∩ B = B ', '∩', ' A'] },
  ])
  assert.deepEqual(filterQuestions({ ...all, query: 'B ⊃ A' }), [law])
  assert.equal(law.clips[0].page, 3)
  assert.equal(law.word[0].page, 3)
  assert.equal(law.clips[0].marks.length, 1)
  assert.equal(law.word[0].marks.length, 1)
  const formulas = JSON.parse(readFileSync('src/discussion/formulas.json', 'utf8'))
  assert.equal(formulas[law.id], 'word-l1.png')
})
test('Сквозные номера сохраняются при поиске, отборе и копировании', () => {
  const third = filterQuestions({ ...all, source: 'l3' })
  const first = third[0]
  assert.ok(first.number > 1)
  assert.deepEqual(
    questions.map((q) => q.number),
    questions.map((_, i) => i + 1),
  )
  assert.deepEqual(filterQuestions({ ...all, query: '№ ' + first.number }), [first])
  assert.deepEqual(filterQuestions({ ...all, query: '#' + first.number }), [first])
  assert.deepEqual(filterQuestions({ ...all, focus: first.id }), [first])
  assert.ok(discussionText([first]).startsWith(first.number + '. Лекция 3, с. '))
})
test('Разделение лекций и заданий', () => {
  assert.deepEqual(filterQuestions(all), questions)
  const practice = filterQuestions({ ...all, source: 'tasks' })
  assert.deepEqual(
    practice,
    questions.filter((q) => /^p\d+$/.test(q.source)),
  )
  assert.ok(practice.some((entry) => entry.id === 'p7-02'))
  const request = { ...all, query: 'РАСЧЕТ 84', kind: 'Д', source: 'p10', web: 'И' }
  const results = filterQuestions(request)
  assert.equal(results.length, 1)
  assert.match(results[0].reason, /184 − 2.*50 = 84/)
  assert.equal(filterQuestions({ ...request, source: 'lectures' }).length, 0)
  assert.equal(filterQuestions({ ...request, web: 'В' }).length, 0)
  const example = filterQuestions({ ...all, query: 'НОТАЦИЯ выпукл', source: 'l10' })
  assert.equal(example.length, 1)
  assert.match(example[0].reason, /середина 1,5/)
  assert.equal(filterQuestions({ ...all, focus: 'нет' }).length, 0)
})
test('Связанные строки одного расчёта открываются вместе и учитываются один раз', () => {
  const [minimum] = filterQuestions({ ...all, query: '0,956465591 21,956' })
  assert.equal(minimum.id, 'l8-29')
  assert.equal(minimum.clips.length, 1)
  const step = filterQuestions({ ...all, query: '0,018548 0,355045' })
  assert.equal(step.length, 1)
  assert.deepEqual([...new Set(step[0].clips.map((clip) => clip.page))], [14, 15])
  for (const focus of ['l7-04', 'l8-30', 'l9-35', 'l9-36', 'l9-39', 'l10-31']) {
    assert.deepEqual(filterQuestions({ ...all, focus }), [])
  }
})
test('Общие страницы статистики', () => {
  const third = filterQuestions({ ...all, source: 'l3' })
  const fourth = filterQuestions({ ...all, source: 'l4' })
  const read = (name: string) => JSON.parse(readFileSync('src/course/sources/' + name + '.json', 'utf8'))
  const source3 = read('lecture-03-probability')
  const source4 = read('lecture-04-statistics')
  assert.deepEqual(source3.slice(190), source4)
  for (const item of fourth) {
    assert.ok(third.includes(item), item.id)
    assert.equal(item.parallel, item.page + 10)
    assert.equal(filterQuestions({ ...all, focus: item.id }).length, 1)
  }
})
test('Вариант 2 отбирает вопросы по данным работ и не включает уравнение варианта 1', () => {
  const selection = filterQuestions({ ...all, view: 'variant2' })
  assert.equal(variantCount, selection.length)
  assert.deepEqual(
    selection.map((q) => q.id),
    ['l7-06', 'l8-20', 'p10-01'],
  )
  assert.ok(selection.every((q) => q.variant === 2))
  assert.doesNotMatch(discussionText(selection), /2eˣ|вариант 1/iu)
  assert.deepEqual(filterQuestions({ ...all, view: 'variant2', source: 'tasks' }), [selection[2]])
  const item = selection.at(-1)!
  const chosen = filterQuestions({ ...all, focus: item.id })
  assert.deepEqual(chosen, [item])
  const text = discussionText(chosen)
  for (const part of [
    item.place,
    item.statement.replaceAll('**', ''),
    item.reason,
    item.question,
    'с. ' + item.page,
  ])
    assert.ok(text.includes(part))
  assert.equal(discussionText([]), '')
  assert.ok(!text.includes(selection[0].question))
})

test('Каждый снимок открывает страницу оригинала и содержит выделенное место', () => {
  for (const q of questions) {
    const doc = bySource.get(q.source)!.material
    assert.equal(q.clips[0].page, q.page, q.id)
    for (const { page, top, bottom, marks } of q.clips) {
      assert.ok(page >= 1 && page <= doc.pages, q.id)
      assert.ok(top >= 0 && top < bottom && bottom <= 2240, q.id)
      assert.ok(marks.length, q.id)
      for (const [x, y, width, height] of marks) {
        assert.ok(x >= 72 && width > 0 && x + width <= 1512, q.id)
        assert.ok(y >= top && height > 0 && y + height <= bottom, q.id)
      }
    }
  }
  const [law] = filterQuestions({ ...all, query: 'Согласованность матричной' })
  assert.equal(law.id, 'l5-16')
  assert.equal(law.web, 'И')
  assert.match(law.reason, /‖Ax‖₁ = 3/)
})

test('Числа для первого шага обоих методов воспроизводятся на данных варианта 2', () => {
  const f = (x: number) => x ** 2 * Math.cos(2 * x) + 1
  const chord = 1 + (0.2 * f(1)) / (f(1) - f(1.2))
  const [first, second] = filterQuestions({ ...all, view: 'variant2', source: 'lectures' })
  assert.ok(first.reason.includes(chord.toFixed(6).replace('.', ',')))
  const g = (x: number) => 3 * x ** 4 - 37 * x + 13
  const x1 = Math.sqrt(5) - 1
  const x2 = 2 - x1
  const minimum = Math.cbrt(37 / 12)
  assert.ok(g(x1) < g(x2) && minimum > x2 && minimum < 2)
  for (const [value, digits] of [
    [x1, 3],
    [x2, 3],
    [g(x1), 2],
    [g(x2), 2],
    [minimum, 3],
  ]) {
    const formatted = value.toFixed(digits).replace('.', ',').replace('-', '−')
    assert.ok((second.statement + second.reason).includes(formatted), formatted)
  }
})

function excerpt(id: string) {
  const [item] = filterQuestions({ ...all, focus: id })
  const file = bySource.get(item.source)!.material.file.replace('.pdf', '.json')
  const source = JSON.parse(readFileSync('src/course/sources/' + file, 'utf8'))
  return item.blocks.map((n) => source[n - 1])
}

test('В веб-фрагментах исправлены условия вероятности и данные заданий 7 и 10', () => {
  const rule = excerpt('l3-08').join(' ')
  assert.ok(rule.includes('P(B\\mid A)'))
  assert.ok(rule.includes('P(A_k\\mid A_1\\cap\\ldots\\cap A_{k-1})'))
  const roots = excerpt('p7-02').find((b) => b.table).table
  assert.match(roots[1][1], /2e\^x=5x.*Действительных корней нет/s)
  const cuts = excerpt('p10-01').find((b) => b.table).table
  const used = cuts.slice(2, 6).reduce((sum: number, row: string[]) => {
    const count = row[13] === '-' ? 0 : Number(row[13])
    return sum + Number(row[0]) * count
  }, 0)
  assert.equal(used, 2 * 50)
  assert.equal(Number(cuts.at(-1)[13]), 184 - used)
})

test('Пересчитанные шаги спуска в примере 9.4 согласованы с градиентом и точностью', () => {
  const rows: string[][] = excerpt('l9-34')
    .find((b) => b.table)
    .table.slice(1)
  assert.equal(rows.length, 8)
  let x = -1
  let y = 3
  for (const [i, row] of rows.entries()) {
    const [k, step, u, v, value, delta] = row.map((s) => Number(s.replace('−', '-').replace(',', '.')))
    assert.equal(k, i)
    // В таблице координаты и длины шагов округлены до шести и девяти знаков.
    assert.ok(Math.abs(u - (x - step * (4 * x ** 3 - 4 * y))) < 0.000003)
    assert.ok(Math.abs(v - (y - step * (4 * y ** 3 - 4 * x))) < 0.000003)
    assert.ok(Math.abs(value - (u ** 4 + v ** 4 - 4 * u * v)) < 0.000003)
    assert.ok(Math.abs(delta - Math.max(Math.abs(x - u), Math.abs(y - v))) < 0.000002)
    assert.equal(delta < 0.001, i === rows.length - 1)
    x = u
    y = v
  }
})

test('Снимки и копирование используют страницы оригинала', () => {
  const files = JSON.parse(readFileSync('src/discussion/wordFiles.json', 'utf8'))
  const formulas = JSON.parse(readFileSync('src/discussion/formulas.json', 'utf8'))
  for (const q of questions) {
    assert.equal(q.word.length > 0, q.source !== 'l5', q.id)
    assert.equal(Boolean(files[q.source]), q.word.length > 0, q.id)
    assert.equal(originalClips(q), q.source === 'l5' ? q.clips : q.word, q.id)
    const copy = discussionText([q])
    assert.equal(q.web, 'И', q.id)
    for (const [index, { label, parts }] of comparison(q).entries()) {
      assert.ok(parts.length >= 3 && parts.length % 2 === 1, q.id)
      assert.ok(
        parts.every((part, i) => i % 2 === 0 || part.trim().length > 0),
        q.id,
      )
      assert.equal(copy.split('\n')[index + 1], label + ' — ' + parts.join(''), q.id)
    }
    assert.doesNotMatch(copy.split('\n').slice(1, 3).join('\n'), /\*\*/, q.id)
    assert.doesNotMatch(copy, /PDF, с\.|Word, с\.|Вариант для обсуждения/, q.id)
    for (const { page, at, left, right, top, bottom, marks } of q.word) {
      assert.ok(at > 0 && at < 100, q.id)
      assert.ok(0 <= left && left < right && right <= 1584, q.id)
      assert.ok(0 <= top && top < bottom && bottom <= 2240, q.id)
      assert.ok(marks.length > 0, q.id)
      for (const [x, y, w, h] of marks) {
        assert.ok(x >= left && w > 0 && x + w <= right, q.id)
        assert.ok(y >= top && h > 0 && y + h <= bottom, q.id)
      }
      assert.ok(existsSync('static/materials/word/' + q.source + '-' + page + '.png'), q.id)
    }
    if (formulas[q.id]) assert.ok(existsSync('static/materials/word/' + formulas[q.id]), q.id)
  }
  const [rule] = filterQuestions({ ...all, focus: 'l3-08' })
  assert.match(locationLabel(rule), /^Лекция 3, с\. 4\./)
  assert.match(discussionText([rule]), /В веб-версии — .*P\(B \| A\)/)
  const [distribution] = filterQuestions({ ...all, focus: 'l3-18' })
  assert.match(locationLabel(distribution), /^Лекция 3, с\. 6, 7, 8\./)
})
