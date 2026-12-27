import assert from 'node:assert/strict'
import test from 'node:test'
import { formatExample } from '../src/formatExample.ts'

test('Короткие массивы сохраняют строки, числа и специальные символы', () => {
  const data = { labels: ['а, б', '"строка"\n[1, 2]', true, null, -2.5e-8], empty: [] }
  const text = formatExample(data)
  assert.deepEqual(JSON.parse(text), data)
  assert.equal(text.split('\n').length, 4)
  assert.ok(text.includes('"empty": []'))
})

test('Длинный список переносится между значениями', () => {
  const exact = ['x'.repeat(76)]
  assert.equal(formatExample(exact), JSON.stringify(exact))
  const long = ['x'.repeat(77)]
  assert.equal(formatExample(long), JSON.stringify(long, null, 2))
  const values = Array.from({ length: 60 }, (_, i) => i)
  const text = formatExample({ values })
  assert.deepEqual(JSON.parse(text), { values })
  const rows = text.split('\n').slice(2, -2)
  assert.ok(rows.length > 1)
  for (const row of rows) {
    assert.ok(row.length <= 80)
    assert.match(row, /\d+, \d+/)
  }
})

test('Строки матрицы и короткие записи остаются отдельными строками', () => {
  const data = {
    matrix: [
      [1, 2],
      [3, 4],
    ],
    results: [
      { x: 0, y: [1, 2] },
      { x: 1, y: [3, 4] },
    ],
  }
  const text = formatExample(data)
  assert.deepEqual(JSON.parse(text), data)
  assert.ok(text.includes('    [1, 2],\n    [3, 4]'))
  assert.ok(text.includes('    {"x": 0, "y": [1, 2]},\n    {"x": 1, "y": [3, 4]}'))
})
