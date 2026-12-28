import test from 'node:test'
import assert from 'node:assert/strict'
import katex from 'katex'
import { reviewChapters } from '../src/course/reviews.ts'
import { canonicalHash, chapterRoute, link, pageOf } from '../src/routes.ts'
import { questions, reviewGuides } from '../src/course/reviewSources.ts'
import { exercises, reviewSheets } from '../src/course/reviewTasks.ts'
import { reviewNotation } from '../src/course/notation/reviews.ts'
import { findNotation } from '../src/course/notation/search.ts'
import { reviewParts } from '../src/print/plan.ts'

test('Адреса вкладок и листов', () => {
  for (const chapter of reviewChapters) {
    for (const mode of ['theory', 'sources', 'solution', 'notation'] as const) {
      const prefix = mode === 'sources' ? 'materials' : mode
      const href = '#/' + chapter.key + '/' + prefix
      assert.equal(link(chapter.key, mode), href)
      assert.equal(chapterRoute(href)?.review, chapter)
      assert.equal(chapterRoute(href)?.mode, mode)
      assert.equal(canonicalHash('#/exam/' + chapter.key + '/' + mode), href)
    }
    const sheets = '#/' + chapter.key + '/solution/sheets'
    assert.equal(canonicalHash('#/exam/' + chapter.key + '/pdf'), sheets)
    assert.equal(chapterRoute(pageOf(sheets))?.review, chapter)
    for (const prefix of ['lab', 'code', 'unknown', 'sources', 'exam']) {
      assert.equal(chapterRoute('#/' + chapter.key + '/' + prefix), undefined)
    }
    for (const suffix of ['/lab', '/code', '/unknown', '/solution/', '/pdf/notation']) {
      assert.equal(chapterRoute(canonicalHash('#/exam/' + chapter.key + suffix)), undefined)
    }
  }
  assert.equal(chapterRoute('#/unknown/solution'), undefined)
})

test('Задачи по 23 темам программы', () => {
  const ids = reviewChapters.flatMap((c) => [...c.topics])
  assert.equal(ids.length, 23)
  assert.deepEqual(Object.keys(exercises).sort(), [...ids].sort())
  assert.equal(new Set(Object.values(exercises).map((e) => e.task)).size, ids.length)
  for (const chapter of reviewChapters) {
    const { questions: numbers, lectures, books } = reviewGuides[chapter.key]
    assert.ok(numbers.length && numbers.every((n) => n >= 1 && n <= 25 && questions[n]))
    assert.ok(books.length && books.every((b) => b.trim()))
    assert.ok(lectures.length && lectures.every((n) => n >= 1 && n <= 12))
    assert.deepEqual(reviewSheets(chapter).flat(), [...chapter.topics])
    for (const page of reviewSheets(chapter)) assert.ok(page.length >= 2 && page.length <= 3)
    const parts = reviewParts(chapter)
    assert.deepEqual(
      parts.map((p) => p.kind),
      ['theory', 'sources', 'solution', 'notation', 'sheets'],
    )
    assert.ok(parts.every((p) => p.review === chapter.key && !p.chapter))
    assert.equal(parts.at(-1)?.pages, reviewSheets(chapter).length)
  }
  for (const { title, task, steps, check, answer } of Object.values(exercises)) {
    assert.ok(steps.length >= 2 && check !== answer, title)
    for (const value of [title, task, ...steps, check, answer]) {
      assert.ok(value.trim(), title)
      const sections = value.split('$')
      assert.equal(sections.length % 2, 1, title)
      for (let i = 1; i < sections.length; i += 2) {
        katex.renderToString(sections[i], { throwOnError: true, strict: false })
      }
    }
  }
})

test('Нотация по темам разборов', () => {
  for (const { key } of reviewChapters) {
    const scope = findNotation('', '', key)
    const selection = reviewNotation[key]
    assert.deepEqual(scope.map((g) => g.title).sort(), Object.keys(selection).sort())
    for (const group of scope) {
      const expected = selection[group.title]
      if (expected !== true)
        assert.deepEqual(group.rows.map((row) => row[0]).sort(), [...expected].sort())
      else assert.deepEqual(group.rows, findNotation('', group.title)[0].rows)
      assert.deepEqual(findNotation('', group.title, key), [group])
    }
    assert.ok(findNotation(reviewGuides[key].query, '', key).length, key)
    assert.deepEqual(findNotation('Нет такого обозначения', '', key), [])
  }
  assert.ok(findNotation('MPI', '', 'programs').length)
  assert.deepEqual(findNotation('MPI', '', 'models'), [])
  assert.ok(findNotation('число Рейнольдса', '', 'models').length)
  assert.deepEqual(findNotation('число Рейнольдса', '', 'programs'), [])
})
