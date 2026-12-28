import test from 'node:test'
import assert from 'node:assert/strict'
import { canonicalHash, chapterRoute, labDetail, labTabs, link, pageOf } from '../src/routes.ts'
import { reviewChapters } from '../src/course/reviews.ts'
import { graphAnchor, chapterGraphUrl } from '../src/surface/catalog.ts'

test('Именованные адреса всех глав', () => {
  const lectures = [
    'functional-analysis',
    'mathematical-physics',
    'probability',
    'statistics',
    'linear-systems',
    'approximation',
    'nonlinear-equations',
    'one-dimensional-optimization',
    'multidimensional-optimization',
    'constrained-optimization',
    'population-models',
    'economic-models',
  ]
  const paths = new Set(reviewChapters.map(({ key }) => link(key)))
  for (const [i, name] of lectures.entries()) {
    const n = i + 1
    const href = '#/' + name + '/theory'
    assert.equal(link(n), href)
    assert.equal(canonicalHash('#/' + name), href)
    assert.equal(canonicalHash('#/l' + n), href)
    assert.equal(chapterRoute(href)?.n, n)
    assert.equal(canonicalHash(href), href)
    paths.add(href)
  }
  assert.equal(paths.size, 20)
  for (const { key } of reviewChapters) {
    assert.equal(canonicalHash('#/' + key), link(key))
    assert.equal(canonicalHash('#/' + key + '/'), link(key))
  }
  assert.equal(link('processes'), '#/processes/theory')
  assert.equal(canonicalHash('#/exam/processes'), '#/processes/theory')
})

test('Сначала глава, затем вкладка', () => {
  for (const [old, current] of [
    ['#/notation/functional-analysis', '#/functional-analysis/notation'],
    ['#/materials/functional-analysis', '#/functional-analysis/materials'],
    [
      '#/materials/functional-analysis/assignment/section/2',
      '#/functional-analysis/materials/assignment/section/2',
    ],
    ['#/theory/processes/section/correlation', '#/processes/theory/section/correlation'],
    ['#/theory/functional-analysis?graph=sum', '#/functional-analysis/theory?graph=sum'],
    ['#/notation', '#/notation'],
    ['#/notation/all', '#/notation/all'],
    ['#/notation/section/sets', '#/notation/section/sets'],
  ]) {
    assert.equal(canonicalHash(old), current)
    assert.equal(canonicalHash(current), current)
  }
})

test('Префиксы вкладок и документов', () => {
  for (const mode of ['theory', 'sources', 'solution', 'lab', 'code', 'notation'] as const) {
    const href = '#/linear-systems/' + (mode === 'sources' ? 'materials' : mode)
    assert.equal(link(5, mode), href)
    assert.equal(canonicalHash('#/l5/' + mode), href)
    assert.equal(chapterRoute(href)?.mode, mode)
  }
  assert.equal(canonicalHash('#/l2/sources'), '#/mathematical-physics/materials')
  assert.equal(canonicalHash('#5'), '#/linear-systems/lab')
  assert.equal(canonicalHash('#/l2/pdf'), '#/mathematical-physics/solution/sheets')
  for (const page of [
    '#/economic-models/materials/assignment',
    '#/probability/materials/problems',
    '#/systems/materials/assignment',
    '#/statistics/theory/unknown',
    '#/linear-systems/code/unknown',
    '#/missing/theory',
    '#/l0',
    '#/l13',
  ]) {
    assert.equal(chapterRoute(canonicalHash(page)), undefined)
  }
  assert.equal(chapterRoute('#/functional-analysis/materials/problems')?.detail, 'problems')
  assert.equal(chapterRoute('#/systems/materials/questions')?.detail, 'questions')
  assert.equal(chapterRoute('#/linear-systems/code/module/eliminate')?.detail, 'module/eliminate')
})

test('Разделы расчётов', () => {
  for (const [chapter, tabs] of Object.entries(labTabs)) {
    const n = Number(chapter)
    const path = link(n, 'lab')
    for (const [index, [key, title]] of Object.entries(tabs).entries()) {
      const detail = index ? key : undefined
      assert.equal(labDetail(n, title), detail)
      assert.equal(chapterRoute(path + (detail ? '/' + detail : ''))?.detail, detail ?? '')
    }
    assert.equal(chapterRoute(path + '/unknown'), undefined)
  }
  assert.equal(chapterRoute('#/nonlinear-equations/lab/spectrum'), undefined)
})

test('Адреса разделов и моделей', () => {
  for (const [hash, page] of [
    ['#/map/program', '#/map'],
    ['#/map/materials', '#/map'],
    ['#/discussion/section/lecture-4', '#/discussion'],
    ['#/discussion/l1-04', '#/discussion/l1-04'],
    ['#/notation/all/section/sets', '#/notation/all'],
    ['#/statistics/theory/section/hypotheses', '#/statistics/theory'],
    ['#/statistics/materials/assignment/section/2', '#/statistics/materials/assignment'],
    ['#/statistics/solution/task/1', '#/statistics/solution'],
    ['#/statistics/solution/sheets/2', '#/statistics/solution'],
  ])
    assert.equal(pageOf(hash), page)
  const graph = canonicalHash('#/l1?graph=sum')
  assert.equal(graph, '#/functional-analysis/theory?graph=sum')
  assert.equal(graphAnchor(graph), 'sum')
  assert.equal(chapterGraphUrl('sum'), graph)
})
