import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFStream,
  ParseSpeeds,
  type PDFPage,
} from 'pdf-lib'
import { reviewChapters } from '../src/course/reviews.ts'
import { link, topicLink } from '../src/routes.ts'
import { exercises, reviewSheets } from '../src/course/reviewTasks.ts'
import { reviewFiles, reviewGuides } from '../src/course/reviewSources.ts'
import { chapterParts } from '../src/print/plan.ts'
import { chapterFiles } from '../src/course/originals.ts'
import { openBrowser } from '../scripts/print.ts'
import { sheetPages } from '../src/sheets.ts'

const load = (file: string) => PDFDocument.load(readFileSync(file), { parseSpeed: ParseSpeeds.Fastest })
const chapters = Array.from({ length: 12 }, (_, i) => i + 1)

function outline(pdf: PDFDocument) {
  const pages = pdf.getPages().map((p) => p.ref)
  const marks: { title: string; start: number }[] = []
  function visit(parent: PDFDict) {
    let node = parent.lookupMaybe(PDFName.of('First'), PDFDict)
    while (node) {
      const title = node.lookup(PDFName.of('Title'), PDFHexString).decodeText()
      const dest = node.lookup(PDFName.of('Dest'), PDFArray).get(0)
      const start = pages.findIndex((ref) => ref === dest)
      assert.ok(start >= 0, title)
      marks.push({ title, start })
      visit(node)
      node = node.lookupMaybe(PDFName.of('Next'), PDFDict)
    }
  }
  visit(pdf.catalog.lookup(PDFName.of('Outlines'), PDFDict))
  return marks
}

function streams(page: PDFPage) {
  const contents = page.node.Contents()
  assert.ok(contents)
  const items =
    contents instanceof PDFArray
      ? contents.asArray().map((ref) => page.doc.context.lookup(ref, PDFStream))
      : [contents]
  return items.map((stream) => Buffer.from(stream.getContents()))
}

async function checkOriginal(pdf: PDFDocument, start: number, path: string) {
  const source = await load(path)
  for (const [i, page] of source.getPages().entries()) {
    const copy = pdf.getPage(start + i)
    assert.deepEqual(copy.getSize(), page.getSize(), path)
    const original = streams(page)
    const actual = streams(copy)
    assert.equal(actual.length, original.length, path)
    assert.ok(
      original.every((bytes, j) => bytes.equals(actual[j])),
      path + ' · ' + (i + 1),
    )
  }
}

test('Печать главы', async () => {
  const names = [
    'course',
    'notation',
    ...chapters.map((n) => 'chapter-' + n),
    ...reviewChapters.flatMap(({ key }) => ['review-' + key, 'sheets-' + key]),
  ]
  assert.deepEqual(readdirSync('dist/print').sort(), names.map((name) => name + '.pdf').sort())
  for (const n of chapters) {
    const pdf = await load(`dist/print/chapter-${n}.pdf`)
    const marks = outline(pdf)
    const parts = chapterParts(n, n >= 5 && n <= 11)
    assert.deepEqual(
      marks.map((m) => m.title),
      parts.map((p) => p.title),
    )
    assert.equal(marks[0].start, 0)
    for (const [i, { file, kind }] of parts.entries()) {
      const page = marks[i].start
      assert.ok(pdf.getPage(page).node.Contents())
      if (i) assert.ok(page > marks[i - 1].start)
      if (file)
        await checkOriginal(
          pdf,
          page,
          (kind === 'sheets' ? 'static/sheets/' : 'public/materials/') + file,
        )
    }
  }
})

const course = await load('dist/print/course.pdf')
const entries = outline(course)

test('Копирование формул из PDF', async () => {
  const chapter = await load('dist/print/chapter-10.pdf')
  const start = entries.find((entry) => entry.title.startsWith('10. '))!.start
  for (const page of [chapter.getPage(0), course.getPage(start)]) {
    const contents = page.node.lookup(PDFName.of('Contents'), PDFArray)
    const text = contents
      .asArray()
      .map((ref) => {
        const stream = page.doc.context.lookup(ref)
        return stream instanceof PDFRawStream
          ? Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1')
          : ''
      })
      .join('\n')
    const label = PDFHexString.fromText('min cᵀx, Ax = b, x ≥ 0.')
    assert.equal(text.split('/ActualText ' + label).length - 1, 1)
    const font = page.node
      .Resources()!
      .lookup(PDFName.of('Font'), PDFDict)
      .lookup(PDFName.of('Math'), PDFDict)
    const map = font.lookup(PDFName.of('ToUnicode'))
    assert.ok(map instanceof PDFRawStream)
    assert.ok(
      Buffer.from(decodePDFRawStream(map).decode()).toString().includes(label.asString().slice(4)),
    )
  }
})

test('Печать словаря', async () => {
  const pdf = await load('dist/print/notation.pdf')
  const title = 'Словарь нотации'
  assert.deepEqual(outline(pdf), [{ title, start: 0 }])
  const i = entries.findIndex((entry) => entry.title === title)
  const start = entries[i].start
  let end = entries[i + 1].start
  if (!course.getPage(end - 1).node.Contents()) end-- // Пустой оборот перед первой главой.
  assert.equal(pdf.getPageCount(), end - start)
  for (const [j, page] of pdf.getPages().entries()) {
    // У отдельного словаря собственная нумерация в последнем потоке страницы.
    const original = streams(course.getPage(start + j)).slice(0, -1)
    const copy = streams(page).slice(0, -1)
    assert.equal(copy.length, original.length)
    assert.ok(original.length && original.every((bytes, k) => bytes.equals(copy[k])))
  }
})

test('Печать всего курса', async () => {
  assert.deepEqual(
    entries.slice(0, 4).map((e) => e.title),
    ['Карта кандидатского минимума', 'Программа экзамена', 'Вопросы и литература', 'Словарь нотации'],
  )
  assert.equal(entries[0].start, 1)
  await checkOriginal(course, entries[1].start, 'public/materials/program.pdf')
  await checkOriginal(course, entries[2].start, 'public/materials/questions.pdf')
  const links = course.getPage(0).node.Annots()!
  const destinations = links
    .asArray()
    .map((ref) =>
      course.context.lookup(ref, PDFDict).lookup(PDFName.of('Dest'), PDFArray).get(0).toString(),
    )
  assert.deepEqual(
    destinations.sort(),
    entries.map((e) => course.getPage(e.start).ref.toString()).sort(),
  )
  const titles = entries.filter((entry) => /^\d+\. /.test(entry.title))
  assert.deepEqual(
    titles.map((entry) => parseInt(entry.title)),
    chapters,
  )
  const reviews = entries.filter((e) => reviewChapters.some((c) => c.title === e.title))
  assert.deepEqual(
    reviews.map((e) => e.title),
    reviewChapters.map((c) => c.title),
  )
  for (const { start, title } of reviews) assert.equal(start % 2, 0, title)
  for (const [i, { start }] of titles.entries()) {
    const pdf = await load(`dist/print/chapter-${i + 1}.pdf`)
    const end = titles[i + 1]?.start ?? reviews[0].start
    assert.equal(end - start, pdf.getPageCount())
    const local = outline(pdf)
    assert.deepEqual(
      entries.filter((e) => e.start >= start && e.start < end).slice(1),
      local.map((e) => ({ ...e, start: start + e.start })),
    )
    for (const [j, page] of pdf.getPages().entries()) {
      const copy = course.getPage(start + j)
      if (!page.node.Contents()) assert.equal(copy.node.Contents(), undefined)
      else {
        // У сгенерированных страниц различается только последний поток с номером страницы.
        const original = streams(page)
        const actual = streams(copy)
        assert.equal(actual.length, original.length)
        const part = local.findLast((e) => e.start <= j)!
        const numbered = ['Теория', 'Решение', 'Расчёт', 'Исходный код'].includes(part.title)
        if (numbered) original.pop()
        assert.ok(original.length && original.every((bytes, k) => bytes.equals(actual[k])))
      }
    }
  }
})

test('Печать восьми разборов', async () => {
  const sections = ['Теория', 'Материалы', 'Решение', 'Нотация', 'Чистовые листы']
  for (const chapter of reviewChapters) {
    const pdf = await load('dist/print/review-' + chapter.key + '.pdf')
    const sheets = await load('dist/print/sheets-' + chapter.key + '.pdf')
    const marks = outline(pdf)
    assert.deepEqual(
      marks.map((m) => m.title),
      [...sections, 'Программа экзамена', 'Вопросы и литература'],
    )
    assert.equal(marks[0].start, 0)
    for (const [i, mark] of marks.entries()) {
      if (i) assert.ok(mark.start > marks[i - 1].start)
      assert.ok(pdf.getPage(mark.start).node.Contents())
    }
    const first = entries.findIndex((e) => e.title === chapter.title)
    const start = entries[first].start
    assert.deepEqual(
      entries.slice(first + 1, first + 1 + sections.length),
      marks.slice(0, sections.length).map((m) => ({ ...m, start: start + m.start })),
    )
    assert.equal(pdf.getPageCount() % 2, 0)
    await checkOriginal(pdf, marks[5].start, 'public/materials/program.pdf')
    await checkOriginal(pdf, marks[6].start, 'public/materials/questions.pdf')
    const offset = marks[4].start
    const filled = reviewSheets(chapter).length
    assert.equal(sheets.getPageCount(), filled + (filled % 2))
    assert.equal(offset % 2, 0)
    assert.equal(marks[5].start, offset + sheets.getPageCount())
    for (const [j, side] of sheets.getPages().entries()) {
      for (const copy of [side, pdf.getPage(offset + j), course.getPage(start + offset + j)]) {
        if (j === filled) {
          assert.equal(copy.node.Contents(), undefined)
          continue
        }
        assert.ok(
          Math.abs(copy.getWidth() - 595.28) < 0.01 && Math.abs(copy.getHeight() - 841.89) < 0.01,
        )
        const resources = copy.node.Resources()!
        const images = resources
          .lookup(PDFName.of('XObject'), PDFDict)
          .values()
          .map((ref) => copy.doc.context.lookup(ref, PDFStream))
          .filter((stream) => stream.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'))
        assert.equal(images.length, 1)
        assert.equal(String(images[0].dict.get(PDFName.of('Width'))), '2100')
        assert.equal(String(images[0].dict.get(PDFName.of('Height'))), '2970')
        assert.ok(resources.lookup(PDFName.of('Font'), PDFDict).has(PDFName.of('Math')))
        assert.deepEqual(streams(copy), streams(side))
      }
    }
  }
})

test('Двусторонняя печать', () => {
  const sheets = entries.filter((e) => e.title === 'Чистовые листы')
  const filled = [...sheetPages, ...reviewChapters.map((c) => reviewSheets(c).length)]
  assert.equal(sheets.length, 19)
  for (const { title, start } of entries) {
    // Внутренние индексы начинаются с нуля.
    if (/^\d+\. /.test(title) || title === 'Чистовые листы') assert.equal(start % 2, 0, title)
  }
  for (const [i, { start }] of sheets.entries()) {
    const count = filled[i]
    const next = entries.find((e) => e.start > start)
    assert.equal(next?.start ?? course.getPageCount(), start + count + (count % 2))
    if (count % 2) assert.equal(course.getPage(start + count).node.Contents(), undefined)
  }
})

test('Ссылки PDF на карте', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const index = pathToFileURL('dist/index.html')
    await page.goto(index.href + '#/map')
    await page.getByRole('searchbox').first().fill('Нет такого раздела в курсе')
    await page.getByText('Совпадений нет.', { exact: false }).waitFor()
    const links = page.locator('#program').getByRole('link', { name: /\(PDF\)$/ })
    assert.deepEqual(await links.locator('span:first-child').allTextContents(), ['PDF', 'PDF', 'PDF'])
    assert.deepEqual(await links.locator('span:last-child').allTextContents(), [
      'Программа экзамена',
      'Вопросы и литература',
      'Распечатать весь курс',
    ])
    assert.equal(await links.last().getAttribute('target'), '_blank')
    const url = await links.last().evaluate((a: HTMLAnchorElement) => a.href)
    assert.equal(url, new URL('print/course.pdf', index).href)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [1920, 1280, 768, 360]) {
      await page.setViewportSize({ width, height: 900 })
      const row = await links.evaluateAll((items) =>
        items.map((item) => {
          const { top, left, right } = item.getBoundingClientRect()
          const { color, fontSize, fontWeight, backgroundColor } = getComputedStyle(item)
          return { top, left, right, style: { color, fontSize, fontWeight, backgroundColor } }
        }),
      )
      assert.ok(row[0].left >= 0 && row[2].right <= width)
      for (const [i, link] of row.entries()) {
        assert.equal(link.top, row[0].top)
        assert.deepEqual(link.style, row[0].style)
        if (i) assert.ok(row[i - 1].right <= link.left)
      }
    }
  } finally {
    await browser.close()
  }
})

test('Разделы карты', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      localStorage.setItem(
        'math-console.bookmarks',
        JSON.stringify(['#/map/theory/Карта кандидатского минимума', '#/map/theory/Связи между темами']),
      )
    })
    const root = pathToFileURL('dist/index.html').href + '#/map'
    await page.goto(root)
    const outline = page.getByRole('navigation', { name: 'Содержание' })
    await outline.getByRole('button', { name: 'Материалы курса' }).waitFor()
    const titles = ['Темы экзамена', 'Связи между главами', 'Материалы курса']
    assert.equal(await page.locator('#program h2, #program a[href^="#/map/"]').count(), 0)
    assert.deepEqual(await page.locator('main h2 [data-section-title]').allTextContents(), [
      '2. ' + titles[1],
      '3. ' + titles[2],
    ])
    assert.deepEqual(
      await outline
        .locator('[data-bookmarked]')
        .evaluateAll((buttons) => buttons.map((b) => b.ariaLabel)),
      titles.slice(0, 2),
    )
    for (const [id, name] of [
      ['connections', titles[1]],
      ['materials', titles[2]],
      ['program', titles[0]],
    ]) {
      await outline.getByRole('button', { name }).click()
      assert.equal(page.url(), root + '/' + id)
      await page.waitForFunction((id) => {
        const top = document.getElementById(id)!.getBoundingClientRect().top
        return top >= 0 && top < innerHeight
      }, id)
    }
    await page.goto(root + '/materials')
    await outline
      .getByRole('button', { name: titles[2] })
      .and(outline.locator('[aria-current]'))
      .waitFor()
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 850 })
      assert.ok(await page.locator('#materials').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    }
  } finally {
    await browser.close()
  }
})

test('Только PDF преподавателя', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/map/materials')
    const section = page.locator('#materials')
    await section.waitFor()
    const files = [
      'program.pdf',
      'questions.pdf',
      'problems-fan.pdf',
      ...chapters.flatMap((n) =>
        chapterFiles(n)
          .slice(0, 2)
          .map((doc) => doc.file),
      ),
    ]
    assert.equal(files.length, 26)
    assert.deepEqual(
      [...files].sort(),
      readdirSync('public/materials')
        .filter((f) => f.endsWith('.pdf'))
        .sort(),
    )
    const links = section.getByRole('link')
    assert.equal(await links.count(), files.length)
    assert.equal(await section.getByRole('table').count(), 0)
    const grid = section.getByRole('group', { name: 'Лекции и практические задания' })
    assert.equal(await grid.evaluate((el) => getComputedStyle(el).display), 'grid')
    const cards = grid.locator(':scope > div')
    assert.deepEqual(
      await cards.evaluateAll((items) => items.map((item) => item.querySelectorAll('a').length)),
      chapters.map((n) => (n === 12 ? 1 : 2)),
    )
    const documents = await links.evaluateAll(async (anchors) =>
      Promise.all(
        anchors.map(async (el) => {
          const a = el as HTMLAnchorElement
          const response = await fetch(a.href)
          const digest = await crypto.subtle.digest('SHA-256', await response.arrayBuffer())
          return {
            type: response.headers.get('content-type'),
            target: a.target,
            hash: Array.from(new Uint8Array(digest)),
          }
        }),
      ),
    )
    for (const [i, file] of files.entries()) {
      const hash = createHash('sha256')
        .update(readFileSync('public/materials/' + file))
        .digest()
      assert.deepEqual(
        documents[i],
        { type: 'application/pdf', target: '_blank', hash: [...hash] },
        file,
      )
    }
  } finally {
    await browser.close()
  }
})

test('Указатель материалов в книге', () => {
  const page = course.getPage(entries[1].start - 1)
  const links = page.node.Annots()!.asArray()
  const expected = [
    entries[1],
    entries[2],
    entries.find((e) => e.title === 'Задачник')!,
    ...entries.filter((e) => e.title === 'Лекция' || e.title === 'Задание'),
  ]
  assert.equal(links.length, 26)
  assert.deepEqual(
    links.map((ref) => course.context.lookup(ref, PDFDict).lookup(PDFName.of('Dest'), PDFArray).get(0)),
    expected.map(({ start }) => course.getPage(start).ref),
  )
})

test('Вкладки восьми глав', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1600, height: 900 },
    })
    const index = pathToFileURL('dist/index.html')
    const header = page.locator('main > header')
    const tabs = header.getByRole('radiogroup', { name: 'Материалы главы' })
    const article = page.locator('main article')
    const outline = page.getByRole('navigation', { name: 'Содержание' })
    const sheet = page.locator('#sheets')
    await page.addInitScript(() => {
      window.open = (url) => {
        document.body.dataset.pdf = new URL(String(url), location.href).href
        return null
      }
      window.print = () => {
        document.body.dataset.printed = location.hash
      }
    })
    for (const chapter of reviewChapters) {
      const { key, topics } = chapter
      await page.goto(index.href + link(key))
      await tabs.locator('input[value="theory"]:checked').waitFor({ state: 'attached' })
      assert.deepEqual(
        await tabs
          .locator('input')
          .evaluateAll((inputs) => inputs.map((el) => (el as HTMLInputElement).value)),
        ['theory', 'sources', 'solution', 'notation'],
      )
      for (const name of ['Теория', 'Материалы', 'Решение', 'Нотация']) {
        assert.ok(await tabs.getByRole('radio', { name, exact: true }).isVisible())
        if (key !== 'systems') continue
        await tabs.getByRole('button', { name: 'О вкладке «' + name + '»' }).click()
        const dialog = page.getByRole('dialog', { name, exact: true })
        await dialog.waitFor()
        assert.equal(await dialog.locator('.katex-error').count(), 0)
        await page.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
        assert.ok(await tabs.locator('input[value="theory"]').isChecked())
      }
      await tabs.locator('label').filter({ hasText: 'Материалы' }).click()
      await article.locator('a[href*="/theory/section/"]').last().waitFor()
      await page.getByRole('progressbar').waitFor({ state: 'hidden' })
      assert.deepEqual(
        await article
          .locator('a[href*="/theory/section/"]')
          .evaluateAll((links) => links.map((a) => a.getAttribute('href'))),
        topics.map(topicLink),
      )
      for (const [i, file] of reviewFiles.entries()) {
        if (i) {
          await header.locator('label').filter({ hasText: file.title }).click()
          await header.locator('input[value="' + i + '"]:checked').waitFor({ state: 'attached' })
          assert.equal(page.url(), index.href + link(key, 'sources') + '/questions')
        }
        const original = header.getByRole('link', { name: 'Посмотреть оригинал' })
        const size = await original.evaluate(
          async (el: HTMLAnchorElement) => (await (await fetch(el.href)).blob()).size,
        )
        assert.equal(size, readFileSync('public/materials/' + file.file).length)
      }
      await article.getByText('Книги из списка литературы').waitFor()
      assert.deepEqual(
        await article
          .locator('li[value]')
          .evaluateAll((items) => items.map((el) => Number(el.getAttribute('value')))),
        reviewGuides[key].questions,
      )
      await tabs.locator('label').filter({ hasText: 'Решение' }).click()
      await header.getByRole('button', { name: 'Листы PDF' }).click()
      await sheet.waitFor()
      await page.waitForFunction(
        () =>
          window.scrollY > 0 &&
          document.querySelector('#sheets')!.getBoundingClientRect().top < innerHeight,
      )
      const tasks = article.locator('[data-task]')
      assert.deepEqual(
        await tasks.locator('h3 > span:last-child').allTextContents(),
        topics.map((id) => exercises[id].title),
      )
      assert.equal(await tasks.getByText('Проверка.', { exact: true }).count(), topics.length)
      assert.equal(await tasks.getByText('Ответ', { exact: true }).count(), topics.length)
      assert.equal(await sheet.locator('figure').count(), reviewSheets(chapter).length)
      assert.equal(await sheet.locator('[data-review-sheet] section').count(), topics.length)
      assert.equal(
        await outline.locator(':scope > button').count(),
        topics.length + 1 + reviewSheets(chapter).length,
      )
      assert.equal(await sheet.getByRole('link').getAttribute('href'), './print/sheets-' + key + '.pdf')
      assert.equal(await page.locator('.katex-error').count(), 0)
      assert.equal(page.url(), index.href + link(key, 'solution') + '/sheets')
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForURL(index.href + link(key, 'solution'))
      await header.getByRole('button', { name: 'Печать решения', exact: true }).click()
      assert.equal(await page.locator('body').getAttribute('data-printed'), link(key, 'solution'))
      await page.emulateMedia({ media: 'print' })
      assert.ok(
        (await sheet.isHidden()) && (await header.isHidden()) && (await tasks.last().isVisible()),
      )
      await page.emulateMedia({ media: 'screen' })
      await header.getByRole('button', { name: 'Печать всей главы', exact: true }).click()
      assert.equal(
        await page.locator('body').getAttribute('data-pdf'),
        new URL('print/review-' + key + '.pdf', index).href,
      )
      await tabs.locator('label').filter({ hasText: 'Нотация' }).click()
      const search = page.getByRole('searchbox', { name: 'Поиск по словарю' })
      await search.fill('Нет такого обозначения')
      await page.getByText(/Ничего не найдено/).waitFor()
      await search.fill(reviewGuides[key].query)
      await article.locator('table tbody tr').first().waitFor()
      assert.equal(await article.locator('.katex-error').count(), 0)
    }
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(index.href + '#/exam/programs/pdf')
      await sheet.waitFor()
      await page.waitForFunction(() => window.scrollY > 0)
      assert.ok(await tabs.getByRole('radio', { name: 'Решение' }).isChecked())
      assert.ok(await header.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await article.getByRole('link', { name: 'К теории по этой задаче' }).last().click()
      await article.locator('#sparse').waitFor()
      assert.equal(page.url(), index.href + topicLink('sparse'))
    }
  } finally {
    await browser.close()
  }
})

test('Кнопки печати', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const index = pathToFileURL('dist/index.html')
    await page.goto(index.href + '#/notation')
    // Проверяем адреса без запуска системного диалога печати.
    await page.evaluate(() => {
      window.open = (url) => {
        document.body.dataset.pdf = new URL(String(url), location.href).href
        return null
      }
    })
    async function check(name: string, file: string) {
      const button = page.getByRole('button', { name, exact: true })
      await page.locator('body').evaluate((body) => body.removeAttribute('data-pdf'))
      await button.click()
      assert.equal(
        await page.locator('body').getAttribute('data-pdf'),
        new URL('print/' + file, index).href,
      )
    }
    const search = page.getByRole('searchbox', { name: 'Поиск по словарю' })
    await search.fill('Нет такой записи в словаре')
    await page.getByText('Ничего не найдено.', { exact: false }).waitFor()
    for (const width of [1440, 360]) {
      await page.setViewportSize({ width, height: 768 })
      const filter = await page.locator('main summary').boundingBox()
      const field = await search.boundingBox()
      assert.ok(filter && field && Math.abs(filter.y - field.y) < 10)
      const gap = field.x - (filter.x + filter.width)
      assert.ok(gap >= 0 && gap <= 24)
      await check('Печать словаря', 'notation.pdf')
    }
    for (const n of chapters) {
      await page.goto(index.href + '#/l' + n + '/sources')
      await page
        .locator(`aside nav a[aria-current="page"][href="${link(n)}"]`)
        .waitFor({ state: 'attached' })
      const original = page.getByRole('link', { name: 'Посмотреть оригинал', exact: true })
      const size = await original.evaluate(
        async (a: HTMLAnchorElement) => (await (await fetch(a.href)).blob()).size,
      )
      assert.equal(size, readFileSync('public/materials/' + chapterFiles(n)[0].file).length)
      await page.locator('[aria-label="Материалы преподавателя"] :is(p, img)').first().waitFor()
      await check('Печать всей главы', 'chapter-' + n + '.pdf')
    }
  } finally {
    await browser.close()
  }
})

test('Текстовый слой рукописных PDF', async () => {
  let total = 0
  for (const n of [1, 2, 3, 4, 8, 9, 10]) {
    const pdf = await load('dist/sheets/' + n + '.pdf')
    // На второй стороне работы 8 уже есть печатный текст.
    const count = n === 8 ? 1 : sheetPages[n - 1]
    for (const page of pdf.getPages().slice(0, count)) {
      const fonts = page.node.Resources()!.lookup(PDFName.of('Font'), PDFDict)
      const ink = fonts.lookup(PDFName.of('InkText'), PDFDict)
      assert.ok(ink.has(PDFName.of('ToUnicode')))
      const contents = page.node.lookup(PDFName.of('Contents'), PDFArray)
      const stream = contents.lookup(contents.size() - 1, PDFRawStream)
      const ops = Buffer.from(decodePDFRawStream(stream).decode()).toString('ascii')
      assert.match(ops, /3 Tr[\s\S]+\/InkText [\d.]+ Tf[\s\S]+<[0-9A-Fa-f]+> Tj/)
      total++
    }
  }
  assert.equal(total, 11)
})
