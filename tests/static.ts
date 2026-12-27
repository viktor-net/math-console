import { sheetPages, pageImage } from '../src/sheets.ts'
import { chapterFiles, originalPage } from '../src/course/originals.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { openBrowser } from '../scripts/print.ts'
import katex from 'katex'
import type { Locator } from 'playwright-core'

function copySelection(locator: Locator) {
  return locator.evaluate((el) => {
    const selection = document.getSelection()!
    selection.selectAllChildren(el)
    const before = selection.toString()
    const data = new DataTransfer()
    const event = new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true })
    el.dispatchEvent(event)
    return {
      handled: event.defaultPrevented,
      plain: data.getData('text/plain'),
      html: data.getData('text/html'),
      unchanged: selection.toString() === before,
    }
  })
}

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

test('Словарь показывает примеры и типы без переключателей', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      localStorage.setItem('math-console.notation.v1', JSON.stringify({ code: false, types: false }))
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/notation')
    const row = page.locator('tbody tr').filter({ hasText: 'A.IsProperSubsetOf(B)' }).first()
    await row.waitFor()
    assert.equal(await page.getByRole('switch').count(), 0)
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      assert.ok(await row.locator('code[data-lang="cs"]').isVisible())
      assert.ok(await row.locator('code[data-lang="sql"]').isVisible())
      assert.ok(await row.locator('dl').getByText('bool', { exact: true }).isVisible())
    }
  } finally {
    await browser.close()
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

test('Текст и формулы материалов', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    })
    const root = pathToFileURL('dist/index.html').href
    const article = page.getByRole('article', { name: 'Материалы преподавателя' })
    let checked = 0
    for (let n = 1; n <= 12; n++) {
      await page.goto(root + '#/l' + n + '/sources')
      for (const [i, doc] of chapterFiles(n).entries()) {
        const name = doc.file.replace(/\.pdf$/, '.json')
        const blocks = JSON.parse(readFileSync('src/course/sources/' + name, 'utf8'))
        const titles = blocks.flatMap((b: { heading?: string }) => (b.heading ? [b.heading] : []))
        assert.ok(titles.length > 1, name)
        assert.equal(new Set(titles).size, titles.length, name)
        assert.doesNotMatch(titles.join(' '), /Страница \d+/i, name)
        if (i)
          await page
            .locator('header input[value="' + i + '"]')
            .evaluate((el) => (el as HTMLInputElement).click())
        await article.getByRole('heading', { name: titles[0], exact: true }).waitFor()
        await page.evaluate(() => document.fonts.ready)
        assert.deepEqual(await article.locator('h2[data-section-title]').allTextContents(), titles, name)
        assert.equal(
          await article
            .locator('.katex-error, iframe, canvas, object, embed, img:not([src*="/figures/"])')
            .count(),
          0,
          name,
        )
        assert.ok(await article.locator('p').count(), name)
        assert.ok(await article.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), name)
        assert.ok(
          await article
            .locator('p')
            .first()
            .evaluate((el) => {
              const s = getSelection()!
              s.selectAllChildren(el)
              return s.toString().length > 0 && getComputedStyle(el).userSelect !== 'none'
            }),
          name,
        )
        if (n === 1 && i === 0) {
          const symbol = article.locator('.katex-html .mrel').filter({ hasText: '∈' }).first()
          assert.equal(await symbol.evaluate((el) => getComputedStyle(el).userSelect), 'text')
          assert.equal((await copySelection(symbol)).plain, '∈')
          const expression = await copySelection(
            symbol.locator('xpath=ancestor::span[@class="katex-html"]'),
          )
          assert.equal(expression.plain.replace(/\s/g, ''), 'x∈A')
          assert.ok(expression.unchanged)
        }
        if (doc.title === 'Задачник') {
          const headings = await article.locator('h3').allTextContents()
          assert.deepEqual(
            headings.map((title) => Number(/^Задача (\d+)\./.exec(title)?.[1])),
            Array.from({ length: 51 }, (_, k) => k + 1),
          )
        }
        checked++
      }
    }
    assert.equal(checked, 24)
  } finally {
    await browser.close()
  }
})

test('Оглавление по темам', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1366, height: 590 },
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l1/sources')
    const toc = page.locator('aside')
    const section = toc.locator('button[title="Метрические пространства"]')
    await section.click()
    await toc.locator('button[aria-current="location"][title="Метрические пространства"]').waitFor()
    const heading = page.getByRole('heading', { name: 'Метрические пространства', exact: true })
    assert.ok(Math.abs((await heading.boundingBox())!.y - 28) < 2)
    await page.evaluate(() => window.scrollTo(0, 0))
    await toc.locator('button[aria-current="location"][title="Элементы теории множеств"]').waitFor()
    await toc.getByRole('button', { name: 'Следующие разделы' }).click()
    await page.locator('header input[value="1"]').evaluate((el) => (el as HTMLInputElement).click())
    await toc.locator('button[title="1. Неравенство для нормы"]').waitFor()
    assert.deepEqual(
      await toc
        .locator('button[title]')
        .evaluateAll((items) => items.map((el) => el.getAttribute('title'))),
      ['1. Неравенство для нормы', '2. Выбор нормы функции', '3. Расстояние до множества'],
    )
    await page.locator('header input[value="2"]').evaluate((el) => (el as HTMLInputElement).click())
    await page.setViewportSize({ width: 390, height: 844 })
    await page.getByRole('button', { name: 'Меню', exact: true }).click()
    await toc.locator('button[title="20–23. Обратные операторы"]').click()
    assert.equal(await page.locator('dialog[open]').count(), 0)
    const target = page.getByRole('heading', { name: '20–23. Обратные операторы' })
    assert.ok(Math.abs((await target.boundingBox())!.y - 28) < 2)
  } finally {
    await browser.close()
  }
})

test('Выделение на чистовых листах', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    for (const [i, count] of sheetPages.entries()) {
      await page.goto(root + '#/l' + (i + 1) + '/solution')
      await page.locator('#sheets a[href="./sheets/' + (i + 1) + '.pdf"]').waitFor({ state: 'attached' })
      const layers = page.locator('#sheets figure svg')
      assert.equal(await layers.count(), count)
      for (const layer of await layers.all()) {
        const text = await layer.evaluate((el) => {
          const selection = getSelection()!
          selection.selectAllChildren(el)
          return selection.toString()
        })
        assert.ok(text.trim().length > 60)
        if (i === 0) assert.match(text, /Практическая работа № 1\s+1\) Пусть x, y ∈ X/)
      }
    }
  } finally {
    await browser.close()
  }
})
