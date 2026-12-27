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
import type { Entry, Part } from '../src/print/plan.ts'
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

async function render(page: Page, item: Part | Entry[], compact = false) {
  const { links, formulas } = await page.evaluate(
    ({ item, compact }) => window.book.show(item, compact),
    { item, compact },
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
        if (!entry.chapter) return [entry]
        if (entry.kind !== 'theory') return []
        return [
          {
            title: titles[entry.chapter - 1],
            start: entry.start,
            children: entries.filter((e) => e.chapter === entry.chapter),
          },
        ]
      })
    : entries
  ctx.assign(root, ctx.obj({ Type: 'Outlines', ...branch(root, items) }))
  pdf.catalog.set(PDFName.of('Outlines'), root)
}

async function addContents(page: Page, pdf: PDFDocument, entries: Entry[]) {
  let contents = await render(page, entries)
  // При переносах длинных названий уменьшаем интервалы и заново измеряем ссылки.
  if (contents.doc.getPageCount() > 1) contents = await render(page, entries, true)
  const { doc, links } = contents
  if (doc.getPageCount() !== 1) throw Error('Содержание не помещается на странице')
  const [index] = await pdf.copyPages(doc, [0])
  pdf.removePage(0)
  pdf.insertPage(0, index)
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
  for (const { file, start, pages } of entries) {
    if (file) continue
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

async function assemble(page: Page) {
  const { parts, titles } = await page.evaluate(() => ({
    parts: window.book.parts,
    titles: window.book.titles,
  }))
  const course = await PDFDocument.create()
  const contents: Entry[] = []
  course.addPage(PageSizes.A4) // Содержание заполняем после расчёта всех номеров.
  let chapter = await PDFDocument.create()
  let entries: Entry[] = []
  for (const [i, part] of parts.entries()) {
    const { chapter: n, file, kind } = part
    const target = n ? chapter : course
    if (kind === 'sheets' || kind === 'exam') finishSheet(target)
    const start = target.getPageCount() + 1
    const folder = kind === 'sheets' ? 'static/sheets' : 'public/materials'
    const doc = file
      ? await PDFDocument.load(await readFile(folder + '/' + file), { parseSpeed: ParseSpeeds.Fastest })
      : (await render(page, part)).doc
    const pages = doc.getPageCount()
    if (!pages || (part.pages && pages !== part.pages)) throw Error('Проверьте страницы ' + part.title)
    await append(target, doc)
    const entry = { ...part, start, pages }
    if (!n) {
      contents.push(entry)
      // Курс уже получил копию страниц без локальной нумерации словаря.
      if (kind === 'notation') await save(doc, kind, part.title, [{ ...entry, start: 1 }])
      continue
    }
    entries.push(entry)
    if (parts[i + 1]?.chapter === n) continue
    finishSheet(chapter)
    finishSheet(course)
    const offset = course.getPageCount()
    contents.push(...entries.map((e) => ({ ...e, start: e.start + offset })))
    // Сначала копируем главу в курс, затем добавляем локальные номера и закладки.
    await append(course, chapter)
    await save(chapter, 'chapter-' + n, titles[n - 1], entries)
    chapter = await PDFDocument.create()
    entries = []
  }
  await addContents(page, course, contents)
  await save(course, 'course', 'Вычислительная консоль · Весь курс', contents, titles)
}

export async function makeBooks() {
  const html = await printTemplate()
  await mkdir('dist/print', { recursive: true })
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ viewport: { width: 794, height: 1123 } })
    page.on('pageerror', (error) => console.error(error))
    await page.emulateMedia({ media: 'print', reducedMotion: 'reduce' })
    await page.setContent(html)
    await page.waitForFunction(() => !!window.book)
    await assemble(page)
  } finally {
    await browser.close()
  }
}

if (import.meta.main) await makeBooks()
