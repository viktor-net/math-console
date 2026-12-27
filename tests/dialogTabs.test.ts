import assert from 'node:assert/strict'
import test from 'node:test'
import katex from 'katex'
import { chapterGuides } from '../src/course/chapterGuides.ts'
import { connections } from '../src/course/connections.ts'
import { findNotation } from '../src/course/notation/search.ts'
import { chapterFiles } from '../src/course/originals.ts'
import { reviewFiles } from '../src/course/reviewSources.ts'
import { dialogTitles, modes, notationTabs, sourceTabs } from '../src/dialogTabs.ts'

test('Короткие подписи вкладок модальных окон', () => {
  const labels = [
    ...Object.values(dialogTitles),
    ...Object.values(modes),
    ...notationTabs.map((tab) => tab.label),
    ...chapterFiles(1).map((file) => file.title),
    ...reviewFiles.map((file) => file.title),
    ...sourceTabs('constraints').map((tab) => tab.label),
    ...connections.map((topic) => topic.tabTitle),
  ]
  for (const label of labels) {
    assert.match(label, /^\S+(?: \S+)?$/u, `«${label}» — нужно одно или два слова`)
    assert.ok([...label].length <= 12, `«${label}» — максимум 12 символов`)
    assert.doesNotMatch(label, /…|\.\.\./u)
  }
})

test('Примеры для 12 глав', () => {
  const questions = new Set<string>()
  for (let n = 1; n <= 12; n++) {
    const guide = chapterGuides[n]
    assert.ok(guide.question && guide.explanation && guide.lecture, 'Глава ' + n)
    questions.add(guide.question)
    assert.ok(findNotation(guide.query, '', n)[0]?.rows.length, guide.query)
    assert.equal(!!guide.assignment, n !== 12, 'Условие ' + n)
    assert.equal(!!guide.check, n !== 12, 'Проверка ' + n)
    assert.equal(!!guide.experiment, n >= 5 && n <= 11, 'Расчёт ' + n)
    const { experiment } = guide
    if (experiment) assert.ok(experiment.title && experiment.text && experiment.code, 'Опыт ' + n)
    for (const text of [
      guide.explanation,
      guide.lecture,
      guide.assignment,
      guide.check,
      experiment?.text,
    ]) {
      if (!text) continue
      const parts = text.split('$')
      assert.equal(parts.length % 2, 1, text)
      for (let i = 1; i < parts.length; i += 2) {
        katex.renderToString(parts[i], { throwOnError: true, strict: false })
      }
    }
  }
  assert.equal(questions.size, 12)
})

test('Вкладки тем короче названий карточек', () => {
  assert.equal(new Set(connections.map((topic) => topic.tabTitle)).size, connections.length)
  for (const { title, tabTitle } of connections) assert.ok(tabTitle.length < title.length, title)
})

test('Вкладки кода открывают нужные файлы', () => {
  for (const file of ['linear', 'approx', 'roots', 'minimum', 'search', 'constraints', 'populations']) {
    assert.deepEqual(sourceTabs(file), [
      { label: 'Модуль', filename: file + '.ts' },
      { label: 'Общие', filename: 'common.ts' },
      { label: 'Пример', filename: 'example.json' },
    ])
  }
})
