import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { build } from 'vite'
import { chromium, type Page } from 'playwright-core'
import {
  PDFDocument,
  PDFHexString,
  PDFName,
  PageSizes,
  ParseSpeeds,
  StandardFonts,
  rgb,
  type PDFRef,
} from 'pdf-lib'
import type { Entry, IndexPage, Part } from '../src/print/plan.ts'
import { reviewChapters } from '../src/course/reviews.ts'
import { pdfFormulas } from './pdfFormulas.ts'

// Используем тот же Vite, шрифты, компоненты и данные, что и для сайта.
// Промежуточный HTML не попадает в dist.
async function printTemplate() {
  const result = await build({
    mode: 'print',
    publicDir: false,
    logLevel: 'error',
    build: { write: false, rolldownOptions: { input: 'print.html' } },
  })
  const html = [result]
    .flat()
    .flatMap((b) => ('output' in b ? b.output : []))
    .find((f) => f.fileName === 'print.html')
  if (html?.type !== 'asset' || typeof html.source !== 'string') throw Error('Нет шаблона печати')
  return html.source
}

export async function openBrowser() {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH })
  if (existsSync(chromium.executablePath())) return chromium.launch({ channel: 'chromium' })
  try {
    return await chromium.launch({ channel: 'chrome' })
  } catch {
    try {
      return await chromium.launch({ channel: 'msedge' })
    } catch (cause) {
      throw new Error(
        'Для печати установите Chromium командой npx playwright-core install chromium или укажите CHROME_PATH.',
        { cause },
      )
    }
  }
}

async function render(page: Page, item: Part | IndexPage, compact = false, side = 0) {
  const { links, formulas } = await page.evaluate(
    ({ item, compact, side }) => window.book.show(item, compact, side),
    { item, compact, side },
  )
  async function print() {
    const bytes = await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: false })
    return PDFDocument.load(bytes, { parseSpeed: ParseSpeeds.Fastest })
  }
  const doc = await print()
  try {
    pdfFormulas(doc, formulas)
  } catch (error) {
    // В другой версии Chromium формат команд может отличаться. Сохраняем
    // обычную печать без служебной разметки и сообщаем о проблеме при сборке.
    console.warn('Не удалось подготовить копирование формул в PDF.', error)
    await page.evaluate(() => {
      document.querySelectorAll<HTMLElement>('.katex').forEach((el) => el.style.removeProperty('color'))
    })
    return { doc: await print(), links }
  }
  return { doc, links }
}

type Bookmark = { title: string; start: number; children?: Entry[] }

function bookmarks(pdf: PDFDocument, entries: Entry[], titles: string[]) {
  const ctx = pdf.context
  const root = ctx.nextRef()
  function branch(parent: PDFRef, items: Bookmark[]) {
    const refs = items.map(() => ctx.nextRef())
    items.forEach(({ title, start, children }, i) => {
      ctx.assign(
        refs[i],
        ctx.obj({
          Title: PDFHexString.fromText(title),
          Parent: parent,
          Prev: refs[i - 1],
          Next: refs[i + 1],
          Dest: [pdf.getPage(start - 1).ref, 'Fit'],
          ...(children && branch(refs[i], children)),
        }),
      )
    })
    return { First: refs[0], Last: refs.at(-1), Count: parent === root ? items.length : -items.length }
  }
  const items = titles.length
    ? entries.flatMap<Bookmark>((entry) => {
        if (!entry.chapter && !entry.review) return [entry]
        if (entry.kind !== 'theory') return []
        return [
          {
            title: entry.chapter
              ? titles[entry.chapter - 1]
              : reviewChapters.find((c) => c.key === entry.review)!.title,
            start: entry.start,
            children: entries.filter((e) => e.chapter === entry.chapter && e.review === entry.review),
          },
        ]
      })
    : entries
  ctx.assign(root, ctx.obj({ Type: 'Outlines', ...branch(root, items) }))
  pdf.catalog.set(PDFName.of('Outlines'), root)
}

async function fillIndex(page: Page, pdf: PDFDocument, item: IndexPage, at: number) {
  let contents = await render(page, item)
  // При переносах длинных названий уменьшаем интервалы и заново измеряем ссылки.
  if (contents.doc.getPageCount() > 1) contents = await render(page, item, true)
  const { doc, links } = contents
  if (doc.getPageCount() !== 1) throw Error('Указатель не помещается на странице · ' + item.kind)
  const [index] = await pdf.copyPages(doc, [0])
  pdf.removePage(at)
  pdf.insertPage(at, index)
  const pt = 72 / 96
  const x = (px: number) => (12 * 72) / 25.4 + px * pt
  const y = (px: number) => index.getHeight() - (14 * 72) / 25.4 - px * pt
  for (const { left, top, right, bottom, start } of links) {
    index.node.addAnnot(
      pdf.context.register(
        pdf.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [x(left), y(bottom), x(right), y(top)],
          Border: [0, 0, 0],
          Dest: [pdf.getPage(start - 1).ref, 'Fit'],
        }),
      ),
    )
  }
}

async function save(
  pdf: PDFDocument,
  name: string,
  title: string,
  entries: Entry[],
  titles: string[] = [],
) {
  pdf.setTitle(title)
  pdf.setLanguage('ru')
  bookmarks(pdf, entries, titles)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  // Нумеруем только страницы, созданные из приложения. У оригиналов свои поля и нумерация.
  for (const { file, start, pages, kind } of entries) {
    if (file || kind === 'sheets') continue
    for (let n = start; n < start + pages; n++) {
      const page = pdf.getPage(n - 1)
      const text = String(n)
      page.drawText(text, {
        x: page.getWidth() - 37 - font.widthOfTextAtSize(text, 8),
        y: 21,
        size: 8,
        font,
        color: rgb(0.32, 0.39, 0.48),
      })
    }
  }
  const bytes = await pdf.save({ objectsPerTick: 1000 })
  await writeFile('dist/print/' + name + '.pdf', bytes)
  console.log(`${name}.pdf · ${pdf.getPageCount()} стр. · ${(bytes.length / 1048576).toFixed(1)} МБ`)
}

function finishSheet(pdf: PDFDocument) {
  if (pdf.getPageCount() % 2) pdf.addPage(PageSizes.A4)
}

async function append(target: PDFDocument, source: PDFDocument) {
  for (const page of await target.copyPages(source, source.getPageIndices())) target.addPage(page)
}

async function cleanSheets(page: Page, part: Part) {
  const pdf = await PDFDocument.create()
  for (let side = 0; side < part.pages!; side++) {
    const { doc } = await render(page, part, false, side)
    if (doc.getPageCount() !== 1) throw Error('Проверьте размер листа ' + part.review)
    await page.evaluate(() => {
      document.querySelectorAll<HTMLElement>('.katex').forEach((el) => el.style.removeProperty('color'))
    })
    // Снимок и слой выделения получены из одного набора строк. На странице
    // видна одна готовая сторона, под ней сохраняется копируемый текст.
    const image = await doc.embedPng(await page.screenshot())
    if (image.width !== 2100 || image.height !== 2970) {
      throw Error(`Размер изображения ${image.width} × ${image.height} вместо 2100 × 2970`)
    }
    const sheet = doc.getPage(0)
    sheet.setSize(...PageSizes.A4)
    sheet.drawImage(image, { x: 0, y: 0, ...sheet.getSize() })
    await append(pdf, doc)
  }
  finishSheet(pdf)
  const title = reviewChapters.find((c) => c.key === part.review)!.title
  await save(pdf, 'sheets-' + part.review, title + ' · Листы', [
    { ...part, start: 1, pages: part.pages! },
  ])
  return pdf
}

async function assemble(page: Page, sheetPage: Page) {
  const { parts, titles } = await page.evaluate(() => ({
    parts: window.book.parts,
    titles: window.book.titles,
  }))
  const course = await PDFDocument.create()
  const contents: Entry[] = []
  course.addPage(PageSizes.A4) // Содержание заполняем после расчёта всех номеров.
  let materialsPage = 0
  let chapter = await PDFDocument.create()
  let entries: Entry[] = []
  for (const [i, part] of parts.entries()) {
    const { chapter: n, review, file, kind } = part
    const target = n || review ? chapter : course
    if (kind === 'sheets') finishSheet(target)
    const start = target.getPageCount() + 1
    const folder = kind === 'sheets' ? 'static/sheets' : 'public/materials'
    const doc = file
      ? await PDFDocument.load(await readFile(folder + '/' + file), { parseSpeed: ParseSpeeds.Fastest })
      : kind === 'sheets'
        ? await cleanSheets(sheetPage, part)
        : (await render(page, part)).doc
    // Указатель завершает карту. Резервируем страницу до нумерации оригиналов и глав.
    if (kind === 'map') {
      materialsPage = target.getPageCount() + doc.getPageCount()
      doc.addPage(PageSizes.A4)
    }
    const pages = doc.getPageCount()
    const expected = review && kind === 'sheets' ? part.pages! + (part.pages! % 2) : part.pages
    if (!pages || (expected && pages !== expected)) throw Error('Проверьте страницы ' + part.title)
    await append(target, doc)
    const entry = { ...part, start, pages }
    if (!n && !review) {
      contents.push(entry)
      // Курс уже получил копию страниц без локальной нумерации словаря.
      if (kind === 'notation') await save(doc, kind, part.title, [{ ...entry, start: 1 }])
      continue
    }
    entries.push(entry)
    const next = parts[i + 1]
    if (next?.chapter === n && next?.review === review) continue
    finishSheet(chapter)
    finishSheet(course)
    const offset = course.getPageCount()
    contents.push(...entries.map((e) => ({ ...e, start: e.start + offset })))
    // Сначала копируем главу в курс, затем добавляем локальные номера и закладки.
    await append(course, chapter)
    if (review) {
      // Общие оригиналы уже стоят в начале курса. Добавляем их только в отдельную главу.
      for (const original of contents.filter((e) => !e.chapter && !e.review && e.kind === 'original')) {
        entries.push({ ...original, start: chapter.getPageCount() + 1 })
        const indices = Array.from({ length: original.pages }, (_, j) => original.start - 1 + j)
        for (const copy of await chapter.copyPages(course, indices)) chapter.addPage(copy)
      }
      finishSheet(chapter)
      await save(
        chapter,
        'review-' + review,
        reviewChapters.find((c) => c.key === review)!.title,
        entries,
      )
    } else if (n) {
      await save(chapter, 'chapter-' + n, titles[n - 1], entries)
    }
    chapter = await PDFDocument.create()
    entries = []
  }
  await fillIndex(page, course, { kind: 'contents', entries: contents }, 0)
  await fillIndex(page, course, { kind: 'materials', entries: contents }, materialsPage)
  await save(course, 'course', 'Вычислительная консоль · Весь курс', contents, titles)
}

export async function makeBooks() {
  const html = await printTemplate()
  await mkdir('dist/print', { recursive: true })
  const browser = await openBrowser()
  try {
    async function template(deviceScaleFactor: number) {
      const page = await browser.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor })
      page.on('pageerror', (error) => console.error(error))
      await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' })
      await page.setContent(html)
      await page.waitForFunction(() => !!window.book)
      return page
    }
    await assemble(await template(1), await template(2100 / 794))
  } finally {
    await browser.close()
  }
}

if (import.meta.main) await makeBooks()
