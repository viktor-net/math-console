import assert from 'node:assert/strict'
import test from 'node:test'
import katex from 'katex'
import { connections } from '../src/course/connections.ts'
import { topics } from '../src/course/exam.ts'

const lessons = new Set(topics.flatMap((t) => t.lesson ?? []))
const reviews = new Set(topics.flatMap((t) => t.review ?? []))

test('Карточки охватывают все лекции программы', () => {
  const sources = connections.flatMap((card) => card.sources)
  assert.deepEqual(new Set(sources.filter((s) => typeof s === 'number')), lessons)
})

test('Ссылки в карточках ведут к существующим лекциям и подразделам обзора', () => {
  for (const { sources: items } of connections) {
    assert.equal(new Set(items).size, items.length)
    for (const item of items) {
      assert.ok(typeof item === 'number' ? lessons.has(item) : reviews.has(item), String(item))
    }
  }
})

function checkFormulas(text: string, title: string) {
  const parts = text.split('$')
  assert.equal(parts.length % 2, 1, title)
  for (let i = 1; i < parts.length; i += 2) {
    assert.ok(parts[i].trim(), title)
    katex.renderToString(parts[i], { throwOnError: true, strict: false })
  }
}

test('У всех 12 карточек есть разбор с теми же источниками, выводом и самопроверкой', () => {
  assert.equal(connections.length, 12)
  assert.equal(new Set(connections.map((c) => c.title)).size, connections.length)
  for (const { title, sources, text, steps, question, result, check, answer } of connections) {
    assert.ok(sources.length >= 2, title)
    assert.deepEqual(new Set(steps.flatMap((step) => step.source ?? [])), new Set(sources), title)
    assert.ok(question && result && check && answer, title)
    for (const value of [text, result, answer]) checkFormulas(value, title)
    for (const step of steps) {
      assert.ok(step.title && step.text && step.detail, title)
      checkFormulas(step.text, title)
      checkFormulas(step.detail, title)
      if (step.formula) {
        katex.renderToString(step.formula, { throwOnError: true, strict: false })
        assert.ok(step.symbols?.length, step.title)
        const names = new Set<string>()
        for (const [notation, meaning] of step.symbols) {
          assert.ok(notation.trim() && meaning.trim() && !names.has(notation), step.title)
          names.add(notation)
          katex.renderToString(notation, { throwOnError: true, strict: false })
          checkFormulas(meaning, step.title)
        }
      }
    }
  }
})
