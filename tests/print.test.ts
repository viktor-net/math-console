import assert from 'node:assert/strict'
import test from 'node:test'
import { readdirSync } from 'node:fs'
import { chapterParts } from '../src/print/plan.ts'

test('Состав печатной главы', () => {
  for (let n = 1; n <= 12; n++) {
    const lab = n >= 5 && n <= 11
    const parts = chapterParts(n, lab)
    assert.ok(parts.every((part) => part.chapter === n))
    assert.deepEqual(
      parts.map((p) => p.title),
      [
        'Теория',
        ...(n <= 11 ? ['Решение'] : []),
        ...(lab ? ['Расчёт', 'Исходный код'] : []),
        'Лекция',
        ...(n <= 11 ? ['Задание'] : []),
        ...(n === 1 ? ['Задачник'] : []),
        ...(n <= 11 ? ['Чистовые листы'] : []),
      ],
    )
    if (n <= 11) assert.equal(parts.at(-1)?.file, n + '.pdf')
  }
})

test('Все вложения распределены по главам без повторов', () => {
  const parts = Array.from({ length: 12 }, (_, i) => chapterParts(i + 1, i >= 4 && i <= 10)).flat()
  const files = parts.filter((p) => p.file)
  const originals = readdirSync('public/materials').filter(
    (name) => !['questions.pdf', 'program.pdf'].includes(name),
  )
  const sheets = readdirSync('static/sheets').filter((name) => name.endsWith('.pdf'))
  assert.deepEqual(files.map((p) => p.file).sort(), [...originals, ...sheets].sort())
  assert.equal(
    files.reduce((count, p) => count + p.pages!, 0),
    233,
  )
})
