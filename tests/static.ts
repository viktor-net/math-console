import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

test('Статика', () => {
  assert.deepEqual(readdirSync('dist'), ['index.html', 'sheets'])
  const html = readFileSync('dist/index.html', 'utf8')
  assert.match(html, /<script[^>]*type="module"[^>]*>/)
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+stylesheet|[a-z]:[\\/]reon-iam/i)
  assert.match(html, /data:font\/woff2;base64,/)
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  assert.ok(css.length > 1000)
  assert.equal(html.split('data:application/pdf;base64,').length - 1, 14)
  for (const path of css.matchAll(/url\(\s*['"]?([^)'"\s]+)/g)) assert.match(path[1], /^(data:|#)/)
  for (const file of ['linear', 'approx', 'roots', 'minimum', 'search', 'constraints', 'populations']) {
    assert.ok(html.includes(file + '.ts'))
  }
})

test('У каждой работы есть чистовой PDF, совпадающий с исходным файлом', () => {
  const sheets = readdirSync('dist/sheets')
  assert.equal(sheets.length, 11)
  for (let n = 1; n <= 11; n++) {
    const name = n + '.pdf'
    const bytes = readFileSync('dist/sheets/' + name)
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
    assert.ok(bytes.equals(readFileSync('static/sheets/' + name)), name)
  }
})
