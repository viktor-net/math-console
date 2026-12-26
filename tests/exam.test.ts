import test from 'node:test'
import assert from 'node:assert/strict'
import { selectTopics, topics, exam, type Progress } from '../src/course/exam.ts'

test('Четыре раздела и все лекции отражены в программе без повторяющихся ключей', () => {
  assert.equal(exam.length, 4)
  assert.equal(new Set(topics.map((t) => t.id)).size, topics.length)
  for (let n = 1; n <= 12; n++) {
    const links = topics.filter((t) => t.link === 'l' + n)
    assert.ok(links.length > 0, 'Лекция ' + n)
    for (const t of links) assert.equal(t.lesson?.replace('+', ''), 'Л' + n)
  }
})

test('Осталось и Освоено образуют разбиение текущей выборки', () => {
  const completed = Object.fromEntries(topics.map((t, i) => [t.id, i % 3 === 0]))
  const ids = (done: Progress, q: string, f: number) =>
    selectTopics(done, q, f).visible.flatMap((s) => s.blocks.flatMap((b) => b.topics.map((t) => t.id)))
  for (const done of [{}, completed, Object.fromEntries(topics.map((t) => [t.id, true]))]) {
    for (const q of ['', 'Л1', 'Лекция 10', 'методы', 'нет такого названия']) {
      const [a, b, c] = [0, 1, 2].map((f) => ids(done, q, f))
      assert.deepEqual([...b, ...c].sort(), a.slice().sort())
      assert.ok(b.every((id) => !done[id]) && c.every((id) => done[id]))
      assert.deepEqual(selectTopics(done, q, 0).counts, [a.length, b.length, c.length])
    }
  }
})

test('Номер лекции отделяет Л1 от Л10, Л11 и Л12', () => {
  const done = { '1a': true }
  assert.deepEqual(selectTopics(done, 'Л1', 0).counts, [4, 3, 1])
  for (const query of ['Лекция № 1', 'Глава 1', '1', 'л1']) {
    assert.deepEqual(selectTopics(done, query, 0).counts, [4, 3, 1])
  }
  assert.equal(selectTopics(done, 'Л12', 0).counts[2], 0)
  assert.equal(selectTopics(done, 'Л12', 0).doneCount, 1)
})
