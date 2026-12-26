import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { selectTopics, topics, exam } from '../src/course/exam.ts'

const chapters = Array.from({ length: 12 }, (_, i) => ({
  n: i + 1,
  short: i === 11 ? 'Экономические модели' : '',
  title: i === 11 ? 'Модели экономических систем' : '',
}))

test('Карта показывает четыре раздела и все 38 тем по одному разу', () => {
  const { count, sections } = selectTopics(chapters, '')
  assert.deepEqual(
    sections.map((s) => s.n),
    [1, 2, 3, 4],
  )
  assert.equal(count, 38)
  const ids = sections.flatMap((s) => s.blocks.flatMap((b) => b.topics.map((t) => t.id)))
  assert.equal(new Set(ids).size, count)
  assert.deepEqual(
    ids,
    topics.map((t) => t.id),
  )
})

test('Номера лекций идут по порядку внутри каждого раздела', () => {
  const { sections } = selectTopics(chapters, '')
  const numbers = sections.map((s) => s.blocks.flatMap((b) => b.topics.flatMap((t) => t.lesson ?? [])))
  assert.deepEqual(numbers, [[1, 1, 1, 1, 2, 2, 3, 4, 12], [5, 5, 5, 6, 6, 7, 8, 9, 10], [11], []])
})

test('Охват тем задан программой', () => {
  const ids = (state: string) => topics.filter((t) => t.coverage === state).map((t) => t.id)
  assert.deepEqual(ids('partial'), ['2b', '2f'])
  assert.equal(ids('covered').length, 17)
  assert.equal(ids('review').length, 12)
  assert.equal(ids('special').length, 7)
  const special = selectTopics(chapters, '', 4)
  assert.equal(special.sections.length, 1)
  assert.deepEqual(
    special.sections[0].blocks.flatMap((b) => b.topics.map((t) => t.id)),
    ids('special'),
  )
})

test('Обзор повторяет порядок разделов программы и связывает первый раздел с лекциями', () => {
  const source = readFileSync('src/course/pages/ExamRest.tsx', 'utf8')
  const sections = [...source.matchAll(/<Section title="([^"]+)">([\s\S]*?)<\/Section>/g)]
  assert.deepEqual(
    sections.map((m) => m[1]),
    exam.map((s) => `Раздел ${s.n}. ${s.title}`),
  )

  const links = [...sections[0][2].matchAll(/href="#\/l(\d+)"/g)].map((m) => Number(m[1]))
  const lessons = exam[0].blocks.flatMap((b) => b.topics.map((t) => t.lesson))
  assert.deepEqual(new Set(links), new Set(lessons))
})

test('Темы обзора ведут к существующим подразделам', () => {
  const source = readFileSync('src/course/pages/ExamRest.tsx', 'utf8')
  const ids = [...source.matchAll(/<Sub id="([^"]+)"/g)].map((m) => m[1])
  for (const t of topics.filter((t) => !t.lesson)) {
    assert.equal(ids.filter((id) => id === t.review).length, 1, t.text)
  }
})

test('Номер лекции отделяет Л1 от Л10, Л11 и Л12', () => {
  for (const q of ['Л1', 'Лекция № 1', 'Глава 1', '1', 'л1', 'работа 1']) {
    const { count, sections } = selectTopics(chapters, q)
    assert.equal(count, 4)
    assert.deepEqual(
      sections.flatMap((s) => s.blocks.flatMap((b) => b.topics.map((t) => t.lesson))),
      [1, 1, 1, 1],
    )
  }
})

test('Поиск учитывает раздел, тему и название главы', () => {
  for (const q of ['марковские', 'Л12', 'экономические модели', 'теория вероятностей процессы']) {
    const result = selectTopics(chapters, q, 1)
    assert.equal(result.count, 1)
    assert.equal(result.sections[0].blocks[0].topics[0].id, '1h')
  }
  assert.equal(selectTopics(chapters, 'марковские', 3).count, 0)
  assert.equal(selectTopics(chapters, 'жесткие ОДУ', 2).count, 1)
  assert.equal(selectTopics(chapters, 'нет такой темы').count, 0)
  assert.deepEqual(
    exam.map((s) => selectTopics(chapters, '', s.n).count),
    [9, 15, 7, 7],
  )
})
