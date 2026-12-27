import assert from 'node:assert/strict'
import test from 'node:test'
import { connections } from '../src/course/connections.ts'
import { chapterFiles } from '../src/course/originals.ts'
import { dialogTitles, modes, sourceTabs } from '../src/dialogTabs.ts'

test('Короткие подписи вкладок модальных окон', () => {
  const labels = [
    ...Object.values(dialogTitles),
    ...Object.values(modes),
    ...chapterFiles(1).map((file) => file.title),
    ...sourceTabs('constraints').map((tab) => tab.label),
    ...connections.map((topic) => topic.tabTitle),
  ]
  for (const label of labels) {
    assert.match(label, /^\S+(?: \S+)?$/u, `«${label}» — нужно одно или два слова`)
    assert.ok([...label].length <= 12, `«${label}» — максимум 12 символов`)
    assert.doesNotMatch(label, /…|\.\.\./u)
  }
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
