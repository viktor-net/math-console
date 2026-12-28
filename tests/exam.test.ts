import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { selectTopics, topics, exam } from '../src/course/exam.ts'
import { reviewChapters, reviewGroups } from '../src/course/reviews.ts'
import { canonicalHash, chapterRoute, link, pageOf, topicLink } from '../src/routes.ts'

const chapters = Array.from({ length: 12 }, (_, i) => ({
  n: i + 1,
  short: i === 11 ? 'Экономические модели' : '',
  title: i === 11 ? 'Модели экономических систем' : '',
}))

test('Карта показывает четыре раздела без повторов тем', () => {
  const { count, sections } = selectTopics(chapters, '')
  assert.deepEqual(
    sections.map((s) => s.n),
    [1, 2, 3, 4],
  )
  assert.equal(count, 43)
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
  assert.deepEqual(numbers, [[1, 1, 1, 1, 2, 2, 3, 4, 12], [5, 5, 6, 6, 7, 8, 9, 10], [11], []])
})

test('Цвет различает лекции, самостоятельные разборы, пробелы и специальную часть', () => {
  const ids = (state: string) => topics.filter((t) => t.coverage === state).map((t) => t.id)
  assert.deepEqual(ids('missing'), ['3h', '3i'])
  assert.equal(ids('covered').length, 18)
  assert.equal(ids('independent').length, 16)
  assert.equal(ids('special').length, 7)
  for (const topic of topics) {
    assert.equal(Boolean(topic.lesson), topic.coverage === 'covered', topic.text)
    assert.equal(Boolean(topic.gap), topic.coverage === 'missing', topic.text)
    assert.equal(Boolean(topic.review), ['independent', 'special'].includes(topic.coverage), topic.text)
    assert.equal(topic.section === 4, topic.coverage === 'special', topic.text)
  }
  const special = selectTopics(chapters, '', 4)
  assert.equal(special.sections.length, 1)
  assert.deepEqual(
    special.sections[0].blocks.flatMap((b) => b.topics.map((t) => t.id)),
    ids('special'),
  )
})

test('Все 23 темы карты ведут в свои главы', () => {
  const links = reviewChapters.flatMap((c) => [...c.topics])
  const questions = topics.filter((t) => t.review)
  assert.equal(links.length, 23)
  assert.deepEqual(links.sort(), questions.map((t) => t.review).sort())
  for (const chapter of reviewChapters) {
    assert.equal(chapterRoute(link(chapter.key))?.review, chapter)
    for (const anchor of chapter.topics) {
      const href = '#/' + chapter.key + '/theory/section/' + anchor
      assert.equal(canonicalHash('#/exam/' + anchor), href)
      assert.equal(topicLink(anchor), href)
      assert.equal(chapterRoute(pageOf(href))?.review, chapter)
      assert.equal(questions.find((t) => t.review === anchor)?.section, chapter.section)
    }
  }
  assert.deepEqual(
    reviewGroups.map((g) => g.chapters.length),
    [6, 2],
  )
  assert.deepEqual(
    reviewGroups.flatMap((g) => [...g.chapters]),
    [...reviewChapters],
  )
  assert.deepEqual(
    reviewChapters.map((c) => c.section),
    [1, 2, 2, 2, 3, 3, 4, 4],
  )
  for (const { title, topics: ids } of reviewChapters) {
    const matched = selectTopics(chapters, title).sections.flatMap((section) =>
      section.blocks.flatMap((block) => block.topics.map((t) => t.review)),
    )
    for (const id of ids) assert.ok(matched.includes(id), title)
  }
})

test('Прежние адреса открывают начало соответствующего раздела', () => {
  for (const [hash, key] of [
    ['#/exam', 'processes'],
    ['#/exam/basics', 'processes'],
    ['#/exam/methods', 'systems'],
    ['#/exam/models', 'models'],
    ['#/exam/programs', 'programs'],
  ]) {
    assert.equal(canonicalHash(hash), '#/' + key + '/theory')
  }
  assert.equal(chapterRoute(canonicalHash('#/l1'))?.n, 1)
  for (const hash of ['#/map', '#/exam/unknown', '#/exam/ode/']) {
    assert.equal(chapterRoute(canonicalHash(hash)), undefined)
  }
})

test('У каждого вопроса есть один заголовок с адресом', () => {
  const source = readFileSync('src/course/pages/ExamRest.tsx', 'utf8')
  const ids = [...source.matchAll(/<Sub id="([^"]+)"/g)].map((m) => m[1])
  for (const t of topics.filter((t) => t.review)) {
    assert.equal(ids.filter((id) => id === t.review).length, 1, t.text)
  }
})

test('Поиск и ссылки различают темы лекций и самостоятельные дополнения', () => {
  for (const [word, target, chapter] of [
    ['Холецкого', 'cholesky', 5],
    ['сплайны', 'splines', 6],
    ['корреляционная', 'correlation', 3],
    ['правдоподобия', 'estimation', 4],
  ] as const) {
    const result = selectTopics(chapters, word)
    assert.equal(result.count, 1)
    const topic = result.sections[0].blocks[0].topics[0]
    assert.equal(topic.coverage, 'independent')
    assert.equal(topic.review, target)
    assert.equal(selectTopics(chapters, 'л' + chapter + ' ' + word).count, 0)
  }
  assert.equal(selectTopics(chapters, 'Л6 Лагранжу Ньютону').count, 1)
  assert.equal(selectTopics(chapters, 'Л5 Гаусса').count, 1)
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
    [11, 16, 9, 7],
  )
})
