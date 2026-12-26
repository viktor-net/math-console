import { sheetPages, pageImage } from '../src/sheets.ts'
import { chapterFiles, originalPage } from '../src/course/originals.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

test('Статика', () => {
  assert.deepEqual(readdirSync('dist'), ['index.html', 'materials', 'sheets'])
  const html = readFileSync('dist/index.html', 'utf8')
  assert.match(html, /<script[^>]*type="module"[^>]*>/)
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+stylesheet|[a-z]:[\\/]reon-iam/i)
  assert.match(html, /data:font\/woff2;base64,/)
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n')
  assert.ok(css.length > 1000)
  const embedded = [...html.matchAll(/data:application\/pdf;base64,([A-Za-z0-9+/=]+)/g)]
  const files = readdirSync('public/materials').filter((name) => name.endsWith('.pdf'))
  assert.equal(embedded.length, files.length)
  const originals = new Set(embedded.map((match) => match[1]))
  for (const name of files) {
    assert.ok(originals.has(readFileSync('public/materials/' + name).toString('base64')), name)
  }
  for (const path of css.matchAll(/url\(\s*['"]?([^)'"\s]+)/g)) assert.match(path[1], /^(data:|#)/)
  for (const file of ['linear', 'approx', 'roots', 'minimum', 'search', 'constraints', 'populations']) {
    assert.ok(html.includes(file + '.ts'))
  }
})

test('Материалы преподавателя включают 12 лекций, 11 заданий и задачник первой главы', () => {
  const files = ['program.pdf', 'questions.pdf']
  for (let n = 1; n <= 12; n++) {
    const docs = chapterFiles(n)
    const prefix = String(n).padStart(2, '0')
    assert.equal(docs.length, n === 12 ? 1 : n === 1 ? 3 : 2)
    assert.ok(docs[0].file.startsWith('lecture-' + prefix + '-'))
    if (n < 12) assert.equal(docs[1].file, docs[0].file.replace('lecture-', 'practice-'))
    if (n === 1) assert.equal(docs[2].file, 'problems-fan.pdf')
    files.push(...docs.map((d) => d.file))
  }
  assert.deepEqual(files.sort(), readdirSync('public/materials').sort())
})

test('Все 203 страницы преподавателя доступны для просмотра', () => {
  let total = 0
  for (let n = 1; n <= 12; n++) {
    for (const { file, pages } of chapterFiles(n)) {
      assert.equal(readdirSync('dist/materials/' + file.slice(0, -4)).length, pages)
      for (let i = 1; i <= pages; i++) {
        const path = originalPage(file, i)
        const bytes = readFileSync('dist/' + path)
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', path)
        assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, path)
        total++
      }
    }
  }
  assert.equal(total, 203)
})

test('У каждой работы есть чистовой PDF, совпадающий с исходным файлом', () => {
  const sheets = readdirSync('dist/sheets').filter((name) => name.endsWith('.pdf'))
  assert.equal(sheets.length, 11)
  for (let n = 1; n <= 11; n++) {
    const name = n + '.pdf'
    const bytes = readFileSync('dist/sheets/' + name)
    assert.equal(bytes.subarray(0, 5).toString(), '%PDF-')
    assert.ok(bytes.equals(readFileSync('static/sheets/' + name)), name)
  }
})

test('Постраничный просмотр покрывает все 30 заполненных сторон', () => {
  let total = 0
  for (const [i, count] of sheetPages.entries()) {
    for (let page = 1; page <= count; page++) {
      const bytes = readFileSync('dist/' + pageImage(i + 1, page))
      assert.equal(bytes.readUInt16BE(0), 0xffd8)
      assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9)
      total++
    }
  }
  assert.equal(total, 30)
  assert.equal(readdirSync('dist/sheets/view').length, total)
})
