import { sheetPages, pageImage } from '../src/sheets.ts'
import {
  graphTitle,
  graphUrl,
  isExperiment,
  modelEntry,
  sections,
  type GraphKey,
  type ModelKey,
  type Topic,
} from '../src/surface/catalog.ts'
import { guides } from '../src/course/graphExamples.ts'
import { topics } from '../src/course/exam.ts'
import { reviewChapters } from '../src/course/reviews.ts'
import { link, topicLink } from '../src/routes.ts'
import { chapterFiles, originalPage } from '../src/course/originals.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { openBrowser } from '../scripts/print.ts'
import katex from 'katex'
import type { Locator, Page } from 'playwright-core'

// Сначала ждём признак выбранной вкладки, затем её последний фрагмент.
async function waitForMaterial(page: Page) {
  await page.getByRole('progressbar', { name: 'Загрузка материала' }).waitFor({ state: 'hidden' })
}

test('Темы карты занимают одну строку и плавно исчезают перед пометкой или краем', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/map')
    const rows = page.locator('#program li[data-coverage]')
    await rows.first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [2293, 320, 740]) {
      await page.setViewportSize({ width, height: 900 })
      const entries = await rows.evaluateAll(async (items) => {
        // После смены ширины ResizeObserver обновляет признак переполнения.
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        return items.map((row) => {
          const label = row.querySelector('a > span, button > span:not([aria-hidden])')!
          const suffix = label.nextElementSibling
          const box = label.getBoundingClientRect()
          const end = suffix?.getBoundingClientRect()
          const right = row.getBoundingClientRect().right
          const style = getComputedStyle(label)
          return {
            text: label.textContent,
            singleLine: box.height <= parseFloat(style.lineHeight) + 1,
            overflow: label.scrollWidth > label.clientWidth,
            mask: style.maskImage,
            space: (end?.left ?? right) - box.right,
            suffixVisible:
              end &&
              suffix &&
              end.width > 0 &&
              end.right <= right + 1 &&
              getComputedStyle(suffix).maskImage === 'none',
          }
        })
      })
      assert.equal(entries.length, topics.length)
      for (const [i, entry] of entries.entries()) {
        const topic = topics[i]
        const where = `${width} px, ${topic.text}`
        assert.equal(entry.text, topic.text, where)
        assert.ok(entry.singleLine && entry.space >= 0, where)
        if (topic.lesson || topic.coverage === 'independent') assert.ok(entry.suffixVisible, where)
        if (entry.overflow) {
          assert.match(entry.mask, /linear-gradient/, where)
          assert.ok(entry.space < 12, where)
        } else assert.equal(entry.mask, 'none', where)
      }
      if (width === 320) assert.ok(entries.some((entry) => entry.overflow))
      if (width === 740) assert.ok(entries.every((entry) => !entry.overflow))
    }
  } finally {
    await browser.close()
  }
})

test('Легенда карты объясняет цвета, а отметки открывают сведения о выбранной теме', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    await page.goto(root + '#/map')
    const legend = page.getByRole('group', { name: 'Легенда карты' })
    const dialog = page.getByRole('dialog', { name: 'Легенда' })
    await legend.waitFor()
    for (const width of [1920, 1366, 390, 320]) {
      await page.setViewportSize({ width, height: 800 })
      assert.ok(await page.locator('#program').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      for (const [label, state] of [
        ['По лекциям', 'covered'],
        ['Самостоятельно', 'independent'],
        ['Нет разбора', 'missing'],
        ['Специальная часть', 'special'],
      ]) {
        const button = legend.getByRole('button', { name: label })
        await button.click()
        await dialog.waitFor()
        assert.ok(await dialog.getByRole('heading', { name: label, exact: true }).isVisible())
        assert.equal(
          await dialog.locator('li').count(),
          topics.filter((t) => t.coverage === state).length,
        )
        assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
        await page.keyboard.press('Escape')
        await dialog.waitFor({ state: 'hidden' })
        assert.ok(await button.evaluate((el) => el === document.activeElement))
      }
    }
    assert.equal(await page.locator('[data-coverage="missing"] a').count(), 0)
    assert.equal(await page.locator('a[href*="undefined"]').count(), 0)
    for (const [name, id] of [
      ['Метод Холецкого', 'cholesky'],
      ['Кубические интерполяционные сплайны', 'splines'],
    ]) {
      const row = page.locator('[data-coverage="independent"]').filter({ hasText: name })
      await row.getByRole('button').click()
      await dialog.waitFor()
      assert.equal(await dialog.locator('li').count(), 1)
      await dialog.locator('a[href="' + topicLink(id) + '"]').click()
      await page.locator('#' + id).waitFor()
      assert.equal(await page.locator('.katex-error').count(), 0)
      await page.goto(root + '#/map')
      await legend.waitFor()
    }
  } finally {
    await browser.close()
  }
})

test('Три разделителя по центру меню', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/exam/verification')
    const open = page.getByRole('button', { name: 'Меню', exact: true })
    const drawer = page.getByRole('dialog', { name: 'Навигация по курсу' })
    const nav = page.locator('aside nav')
    await nav.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const labels = ['ПО ЛЕКЦИЯМ', 'САМОСТОЯТЕЛЬНЫЕ РАЗБОРЫ', 'СПЕЦИАЛЬНАЯ ЧАСТЬ']
    const titles = [
      'Случайные процессы и оценки',
      'Системы и оптимизация',
      'Численный анализ',
      'ОДУ и разностные схемы',
      'Построение моделей',
      'Нелинейная динамика',
      'Комплексы программ',
      'Вычислительный эксперимент',
    ]
    for (const [width, height] of [
      [1920, 1080],
      [1366, 768],
      [1280, 551],
      [390, 844],
      [320, 540],
    ]) {
      await page.setViewportSize({ width, height })
      if (width <= 960) await open.click()
      await nav.waitFor()
      const links = nav.locator('a')
      assert.equal(await links.count(), 24)
      assert.equal(await links.nth(2).innerText(), 'Интерактивные модели')
      assert.equal(await links.nth(2).getAttribute('href'), '#/graphs')
      assert.equal(await links.nth(3).getAttribute('href'), '#/discussion')
      assert.deepEqual(
        await links.locator('small').allTextContents(),
        Array.from({ length: 12 }, (_, i) => String(i + 1)),
      )
      assert.deepEqual(
        await nav.locator('a[href$="/theory"]:not(:has(small))').allTextContents(),
        titles,
      )
      assert.equal(await nav.locator('a[aria-current="page"]').innerText(), titles[7])
      const menu = await nav.evaluate((el) => {
        const links = Array.from(el.querySelectorAll('a'))
        return {
          bottom: el.getBoundingClientRect().bottom,
          overflow: el.parentElement!.closest('aside')!.scrollHeight - window.innerHeight,
          cut: el.querySelectorAll('[data-overflow]').length,
          dividers: Array.from(el.querySelectorAll('h2'), (h) => {
            const before = getComputedStyle(h, '::before')
            const after = getComputedStyle(h, '::after')
            const range = document.createRange()
            range.selectNodeContents(h)
            const text = range.getBoundingClientRect()
            const box = el.getBoundingClientRect()
            return {
              label: h.innerText,
              start: links.indexOf(h.nextElementSibling as HTMLAnchorElement),
              centered: Math.abs(text.left + text.right - box.left - box.right) < 2,
              lines: [before, after].every(
                (line) =>
                  parseFloat(line.width) > 0 &&
                  line.height === '1px' &&
                  line.backgroundColor !== 'rgba(0, 0, 0, 0)',
              ),
            }
          }),
        }
      })
      assert.ok(menu.bottom <= height && menu.overflow <= 0, width + '×' + height)
      assert.equal(menu.cut, 0)
      assert.deepEqual(
        menu.dividers,
        labels.map((label, i) => ({
          label,
          start: [4, 16, 22][i],
          centered: true,
          lines: true,
        })),
      )
      if (width <= 960) await drawer.getByRole('button', { name: 'Закрыть меню' }).click()
    }

    await page.setViewportSize({ width: 844, height: 390 })
    await open.click()
    await drawer.locator('summary').click()
    for (const label of labels) {
      await drawer.getByRole('group', { name: label, exact: false }).first().waitFor()
    }
    await drawer.getByRole('button', { name: titles[5], exact: true }).click()
    await drawer.waitFor({ state: 'hidden' })
    await page.locator('main article h2').getByText(titles[5], { exact: true }).waitFor()
  } finally {
    await browser.close()
  }
})

test('Восемь глав и переходы с карты', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    await page.goto(root + '#/exam')
    const nav = page.locator('aside nav')
    const outline = page.getByRole('navigation', { name: 'Содержание' })
    const article = page.locator('main article')
    const current = nav.locator('a[aria-current="page"]')
    await article.getByRole('heading', { name: 'Случайные процессы и оценки', exact: true }).waitFor()
    for (const [i, chapter] of reviewChapters.entries()) {
      const { key, title } = chapter
      await nav.locator('a[href="' + link(key) + '"]').click()
      await article.getByRole('heading', { name: title, exact: true }).waitFor()
      await waitForMaterial(page)
      assert.deepEqual(await article.locator('h2').allTextContents(), [title])
      assert.equal(await current.innerText(), title)
      assert.equal(await page.title(), title)
      assert.equal(await page.locator('main > nav, main a[href="#/map"]').count(), 0)
      const names = await article.locator('section > div > h3:first-child').allTextContents()
      assert.deepEqual(
        await outline
          .locator(':scope > button')
          .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label'))),
        [title, ...names],
      )
      const targets = await article
        .locator('section > [id] > h3')
        .evaluateAll((headings) => headings.map((el) => el.parentElement!.id))
      assert.deepEqual(targets, [...chapter.topics])
      assert.equal(await article.locator('.katex-error').count(), 0)
      const next = article.getByRole('link', { name: /^Далее/ })
      if (i + 1 < reviewChapters.length) {
        assert.equal(await next.getAttribute('href'), link(reviewChapters[i + 1].key))
      } else assert.equal(await next.count(), 0)
    }
    for (const [key, id] of [
      ['analysis', 'differentiation'],
      ['nonlinear-dynamics', 'dynamics'],
      ['programs', 'parallel'],
      ['experiment', 'verification'],
    ]) {
      await page.goto(root + '#/map')
      await page.locator('#program a[href="' + topicLink(id) + '"]').click()
      const target = article.locator('#' + id + ' > h3')
      await target.waitFor()
      const label = await target.textContent()
      const selected = outline.locator('[aria-label="' + label + '"][aria-current]')
      await selected.waitFor()
      assert.equal(await current.getAttribute('href'), '#/' + key + '/theory')
      assert.equal(page.url(), root + topicLink(id))
      await page.reload()
      await selected.waitFor()
      assert.ok(await target.isVisible())
      assert.equal(await article.locator('.katex-error').count(), 0)
    }
  } finally {
    await browser.close()
  }
})

test('Кнопки главы сохраняют подписи и равные боковые отступы', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href + '#/l6'
    const header = page.locator('main > header')
    const actions = header
      .getByRole('group', { name: 'Действия главы' })
      .locator('button:visible, a:visible')
    const labels = {
      theory: ['Печать теории', 'Печать всей главы'],
      sources: ['Посмотреть оригинал', 'Печать всей главы'],
      solution: ['Листы', 'Печать решения', 'Печать всей главы'],
      lab: ['Сброс', 'Печать расчёта', 'Печать всей главы'],
      code: ['Печать кода', 'Печать всей главы'],
      notation: ['Печать нотации', 'Печать всей главы'],
    }
    for (const [mode, expected] of Object.entries(labels)) {
      await page.goto(mode === 'theory' ? root : root + '/' + mode)
      await header.locator(`nav input[value="${mode}"]:checked`).waitFor({ state: 'attached' })
      await page.evaluate(() => document.fonts.ready)
      for (const width of [1920, 1536, 1366, 900, 768, 500, 390, 320]) {
        await page.setViewportSize({ width, height: 900 })
        const where = `${mode}, ${width} px`
        // innerText исключает скрытые подписи. Значок PDF сам по себе действие не называет.
        const visible = (await actions.allInnerTexts()).map((text) =>
          text.replace(/^PDF\s*/, '').replace(/\s+/g, ' '),
        )
        assert.deepEqual(visible, expected, where)
        assert.ok(await header.getByRole('radio', { name: 'Код', exact: true }).isVisible(), where)
        const layout = await actions.evaluateAll((items) => {
          const box = items[0].closest('header')!.getBoundingClientRect()
          let edge = box.left
          return items.map((item) => {
            const r = item.getBoundingClientRect()
            const fit =
              r.left >= edge && r.right <= box.right + 1 && item.scrollWidth <= item.clientWidth + 1
            edge = r.right
            // Если кнопка растянется на всю ячейку, одного значения padding для проверки недостаточно.
            const content = [...item.children]
              .map((el) => el.getBoundingClientRect())
              .filter((b) => b.width)
            const left = Math.min(...content.map((b) => b.left)) - r.left
            const right = r.right - Math.max(...content.map((b) => b.right))
            const tag = item.querySelector('span[aria-hidden="true"]')
            const inline =
              !tag ||
              tag.getBoundingClientRect().right <= tag.nextElementSibling!.getBoundingClientRect().left
            const label = tag?.parentElement
            const labelFits =
              !label ||
              (label.scrollWidth <= label.clientWidth + 1 && label.clientHeight <= item.clientHeight)
            return { fit, left, right, inline, labelFits }
          })
        })
        for (const [i, { fit, left, right, inline, labelFits }] of layout.entries()) {
          const button = where + ' ' + expected[i]
          assert.ok(fit, button)
          assert.ok(left >= 8 && left <= 12, button + ' слева ' + left)
          assert.ok(Math.abs(left - right) < 1, button + ' справа ' + right)
          assert.ok(labelFits, button + ' — подпись должна помещаться в кнопке')
          assert.ok(inline, button + ' — значок PDF должен быть слева от подписи')
        }
      }
    }
  } finally {
    await browser.close()
  }
})

test('Оформление вкладок REON', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1920, height: 900 },
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l5')
    const nav = page.locator('main > header nav')
    const theory = nav.locator('input[value="theory"]')
    const materials = nav.locator('input[value="sources"]')
    const group = nav.getByRole('radiogroup')
    const color = (input: Locator) =>
      input.evaluate((el) => getComputedStyle(el.nextElementSibling!).color)
    const active = 'rgb(50, 59, 75)'
    const muted = 'rgb(105, 115, 134)'
    assert.equal(await color(theory), active)
    assert.equal(await color(materials), muted)
    const style = await group.evaluate((el) => {
      const { fontSize, fontFamily, fontWeight } = getComputedStyle(el.querySelector('label > span')!)
      const { backgroundColor, borderRadius } = getComputedStyle(el)
      return { fontFamily, fontSize, fontWeight, backgroundColor, borderRadius }
    })
    assert.match(style.fontFamily, /^"?Segoe UI/)
    assert.equal(style.fontSize, '13px')
    assert.equal(style.fontWeight, '600')
    assert.equal(style.backgroundColor, 'rgb(243, 244, 248)')
    assert.equal(style.borderRadius, '9px')
    await nav.locator('label').filter({ hasText: 'Материалы' }).hover()
    assert.equal(await color(materials), active)
    assert.ok(await theory.isChecked())
    await page.mouse.move(0, 0)
    await theory.press('ArrowRight')
    await nav.locator('input[value="sources"]:checked').waitFor({ state: 'attached' })
    assert.equal(await color(theory), muted)
    assert.equal(await color(materials), active)
    const selected = await group.evaluate((el) => {
      const plate = el.querySelector(':scope > span[aria-hidden]')!
      const box = plate.getBoundingClientRect()
      const label = el.querySelector('input:checked + span')!.getBoundingClientRect()
      return {
        offset: Math.abs(box.left - label.left),
        width: Math.abs(box.width - label.width),
        background: getComputedStyle(plate).backgroundColor,
        shadow: getComputedStyle(plate).boxShadow,
      }
    })
    assert.ok(selected.offset < 1 && selected.width < 1)
    assert.equal(selected.background, 'rgb(255, 255, 255)')
    assert.notEqual(selected.shadow, 'none')
    // В середине короткой вкладки нажатие должно попадать на подпись.
    await nav.locator('label').filter({ hasText: 'Код' }).click()
    await page.getByRole('region', { name: 'Исходный код' }).waitFor()
    assert.equal(await page.getByRole('dialog').count(), 0)
    assert.equal(await color(page.getByRole('radio', { name: 'Модуль' })), active)
  } finally {
    await browser.close()
  }
})

test('На телефоне видны все вкладки расчёта', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 320, height: 800 },
    })
    const root = pathToFileURL('dist/index.html').href
    for (const [chapter, name, count] of [
      [5, 'Раздел работы', 3],
      [7, 'Метод', 4],
      [10, 'Расчёт отходов', 2],
      [11, 'Раздел работы', 5],
    ] as const) {
      await page.goto(root + '#/l' + chapter + '/lab')
      const group = page.locator('[data-lab]').getByRole('radiogroup', { name, exact: true })
      await group
        .getByRole('radio')
        .nth(count - 1)
        .waitFor({ state: 'attached' })
      const fits = await group.evaluate((el) => {
        const container = el.parentElement!
        const labels = [...el.querySelectorAll('label > span')]
        return (
          container.scrollWidth <= container.clientWidth + 1 &&
          el.scrollWidth <= el.clientWidth + 1 &&
          labels.every((s) => s.clientWidth > 0 && s.scrollWidth <= s.clientWidth + 1)
        )
      })
      assert.ok(fits, page.url() + ' ' + name)
      await group.locator('label').last().click()
      await group.locator('label').last().locator('input:checked').waitFor({ state: 'attached' })
      if (chapter === 5) assert.equal(page.url(), root + '#/linear-systems/lab/spectrum')
      if (chapter === 11) assert.equal(page.url(), root + '#/population-models/lab/predator-prey')
      assert.ok(
        await group
          .getByRole('radio')
          .nth(count - 1)
          .isChecked(),
      )
      const aligned = await group.evaluate((el) => {
        const plate = el.querySelector(':scope > span')!.getBoundingClientRect()
        const label = el.querySelector('input:checked + span')!.getBoundingClientRect()
        return Math.abs(plate.top - label.top) < 1 && Math.abs(plate.left - label.left) < 1
      })
      assert.ok(aligned, page.url() + ' ' + name)
    }
  } finally {
    await browser.close()
  }
})

async function dragPointer(page: Page, x: number, y: number, dx: number, dy: number) {
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
}

test('Перетаскивание окна за шапку', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l5')
    const help = page.getByRole('button', { name: 'О вкладке «Расчёт»' })
    const dialog = page.getByRole('dialog', { name: 'Расчёт', exact: true })
    await help.click()
    const title = dialog.getByRole('heading', { name: 'Расчёт', exact: true })
    await title.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const start = (await dialog.boundingBox())!
    const { x: left, y: top } = (await title.boundingBox())!
    const x = left + 10
    const y = top + 15
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 7, y)
    assert.deepEqual(await dialog.boundingBox(), start)
    assert.ok(await dialog.evaluate((el) => el.matches(':modal')))
    await page.mouse.move(x + 8, y)
    assert.ok(Math.abs((await dialog.boundingBox())!.x - start.x - 8) < 1)
    await page.mouse.move(x + 115, y + 85, { steps: 4 })
    await page.mouse.up()
    await page.mouse.move(10, 10)
    const moved = (await dialog.boundingBox())!
    assert.ok(Math.abs(moved.x - start.x - 115) < 1)
    assert.ok(Math.abs(moved.y - start.y - 85) < 1)
    assert.ok(await dialog.evaluate((el) => !el.matches(':modal')))
    assert.notEqual(
      await page.locator('body').evaluate((el) => getComputedStyle(el).overflowY),
      'hidden',
    )

    // Пояснение остаётся на месте, пока читатель выделяет текст.
    const text = (await dialog.locator('[data-dialog-scroll] h3').first().boundingBox())!
    await dragPointer(page, Math.round(text.x + 12), Math.round(text.y + text.height / 2), 100, 0)
    assert.ok(await page.evaluate(() => getSelection()?.toString().trim()))
    assert.deepEqual(await dialog.boundingBox(), moved)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.ok(await help.evaluate((el) => el === document.activeElement))
    await help.click()
    assert.deepEqual(await dialog.boundingBox(), start)
    await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
  } finally {
    await browser.close()
  }
})

test('Границы плавающего окна', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/map')
    const legend = page.getByRole('group', { name: 'Легенда карты' })
    await legend.getByRole('button', { name: 'По лекциям' }).click()
    const dialog = page.getByRole('dialog', { name: 'Легенда' })
    const resize = dialog.getByRole('button', { name: 'Изменить высоту окна' })
    await resize.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const start = (await dialog.boundingBox())!
    await dragPointer(page, start.x + start.width / 2, start.y + 15, 700, 400)
    const moved = (await dialog.boundingBox())!
    const width = () => page.evaluate(() => document.documentElement.offsetWidth)
    assert.ok(Math.abs(moved.x + moved.width + 8 - (await width())) < 1)
    assert.ok(Math.abs(moved.y + moved.height + 8 - 900) < 1)

    // У перемещённого окна при изменении высоты верхний край остаётся на месте.
    const handle = (await resize.boundingBox())!
    await dragPointer(page, handle.x + handle.width / 2, handle.y + handle.height / 2, 0, -68)
    const resized = (await dialog.boundingBox())!
    assert.equal(resized.y, moved.y)
    assert.ok(Math.abs(resized.height - moved.height + 68) < 1)

    await page.setViewportSize({ width: 390, height: 580 })
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const narrow = (await dialog.boundingBox())!
    assert.ok(narrow.x + narrow.width <= (await width()) - 8)
    assert.ok(narrow.y + narrow.height <= 580 - 8)
    await dragPointer(page, narrow.x + 100, narrow.y + 15, -110, -30)
    const corner = (await dialog.boundingBox())!
    assert.equal(corner.x, 8)
    assert.equal(corner.y, 8)
    await dialog.getByRole('button', { name: 'Закрыть', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
  } finally {
    await browser.close()
  }
})

test('Заголовки и содержание пояснений', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1920, height: 900 },
    })
    const root = pathToFileURL('dist/index.html').href
    const header = page.locator('main > header')
    async function check(label: string, ...passages: string[]) {
      const help = header.getByRole('button', { name: 'О вкладке «' + label + '»', exact: true })
      const dialog = page.getByRole('dialog', { name: label, exact: true })
      const url = page.url()
      await help.click()
      await dialog.getByRole('heading', { name: label, level: 2, exact: true }).waitFor()
      const body = await dialog.locator('[data-dialog-scroll]').innerText()
      for (const text of passages) assert.ok(body.includes(text), label + ' — ' + text)
      assert.equal(await dialog.locator('.katex-error').count(), 0)
      assert.ok(
        await dialog
          .locator('[data-dialog-scroll]')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      )
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(page.url(), url)
      assert.ok(await help.evaluate((el) => el === document.activeElement))
      return body
    }
    await page.goto(root + link(5))
    await check('Теория', 'малая невязка', 'Печать теории')
    await check('Материалы', 'Лекция', 'Задание', 'Mathcad', 'Посмотреть оригинал')
    await check('Решение', 'следу матрицы', 'варианта 2', 'Листы')
    await check('Код', 'linear.ts', 'eliminate()', 'common.ts')
    await check('Нотация', 'Ax=b', 'столбец неизвестных')
    assert.ok(await header.getByRole('radio', { name: 'Теория' }).isChecked())
    await page.goto(root + link(1, 'sources'))
    await check('Материалы', 'Задачник', 'Задание общее')
    await check('Лекция', 'Метрические пространства', '14 стр.')
    await check('Задание', 'аксиомам нормы', '1 стр.')
    await check('Задачник', '51 задача', '36 стр.')
    assert.ok(await header.getByRole('radio', { name: 'Лекция' }).isChecked())
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(root + link(12))
    const contents = await check('Материалы', 'Цепях Маркова', '13 стр.')
    assert.doesNotMatch(contents, /Задание|Задачник|вариант/i)
  } finally {
    await browser.close()
  }
})

test('Пояснение сохраняет вкладку, печать открывает окно печати', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    await page.goto(root + link(5))
    const header = page.locator('main > header')
    const help = header.getByRole('button', { name: 'О вкладке «Расчёт»' })
    const dialog = page.getByRole('dialog', { name: 'Расчёт', exact: true })
    for (const width of [1920, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await help.click()
      await dialog.getByRole('heading', { name: 'Расчёт', exact: true }).waitFor()
      assert.match(await dialog.innerText(), /Якоби и Гаусса — Зейделя/)
      assert.match(await dialog.innerText(), /Печать расчёта/)
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(page.url(), root + link(5))
      assert.ok(await header.getByRole('radio', { name: 'Теория' }).isChecked())
    }
    await page.evaluate(() => {
      window.print = () => {
        document.body.dataset.printed = location.hash
      }
    })
    for (const [part, label] of [
      ['theory', 'теории'],
      ['solution', 'решения'],
      ['lab', 'расчёта'],
    ] as const) {
      await page.goto(root + link(5, part))
      const print = header.getByRole('button', { name: 'Печать ' + label, exact: true })
      await print.getByText('PDF', { exact: true }).waitFor()
      await print.click()
      assert.equal(await page.locator('body').getAttribute('data-printed'), link(5, part))
    }
  } finally {
    await browser.close()
  }
})

// Сравниваем ориентацию осей на самом холсте. Перелив выключен, поэтому
// после обратного движения рисунок осей должен в точности восстановиться.
async function compass(canvas: Locator) {
  return canvas.evaluate(async (el: HTMLCanvasElement) => {
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const icon = document.createElement('canvas')
    icon.width = icon.height = Math.round((70 * el.width) / el.clientWidth)
    icon.getContext('2d')!.drawImage(el, 0, 0)
    return icon.toDataURL()
  })
}

// Проверяем также трёхмерные поверхности, доступные по старым закладкам.
const surfaces = sections
  .flatMap((group) => group.topics.flatMap((topic) => topic.models))
  .filter((id): id is GraphKey => !isExperiment(id))

test('Поворот не зависит от места захвата', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      reducedMotion: 'reduce',
    })
    for (const id of surfaces) {
      await page.goto(pathToFileURL('dist/index.html').href + graphUrl(id))
      const figure = page.locator(`[data-surface="${id}"]`)
      const canvas = figure.locator('canvas')
      await canvas.scrollIntoViewIfNeeded()
      await page.evaluate(() => document.fonts.ready)
      const box = (await canvas.boundingBox())!
      async function drag(x: number, y: number, dx: number, dy: number) {
        const a = Math.round(box.x + x * box.width)
        const b = Math.round(box.y + y * box.height)
        await page.mouse.move(a, b)
        await page.mouse.down()
        await page.mouse.move(a + dx, b + dy)
        await page.mouse.up()
        return compass(canvas)
      }
      async function reverse(dx: number, dy: number) {
        const before = await compass(canvas)
        const rotated = await drag(0.5, 0.75, dx, dy)
        assert.ok(rotated !== before, id + ' — нет поворота')
        const after = await drag(0.55, 0.35, -dx, -dy)
        assert.ok(after === before, id + ' — обратное движение не восстановило ракурс')
      }
      await reverse(24, 0)
      await reverse(0, 18)
      if (id === 'search') {
        await figure.getByRole('button', { name: 'Сечение', exact: true }).click()
        await reverse(24, 18)
      }
      if (id === 'heat') {
        const top = figure.getByRole('button', { name: 'Вид сверху' })
        await top.click()
        await reverse(24, 0)
        await top.click()
      }
    }
  } finally {
    await browser.close()
  }
})

test('Цветовая шкала управляет временем и сечением', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 900 },
      reducedMotion: 'reduce',
    })
    const root = pathToFileURL('dist/index.html').href
    await page.goto(root + graphUrl('heat'))
    const main = page.locator('main')
    const bar = main.getByRole('slider', { name: /^Цветовая шкала/ })
    const time = main.getByRole('slider', { name: 'Время t' })
    const play = main.getByRole('button', { name: 'Двигать сечение' })
    await play.click()
    await main.getByRole('button', { name: 'Остановить движение' }).waitFor()
    const box = (await bar.boundingBox())!
    const move = (offset: number) => page.mouse.move(box.x + offset * box.width, box.y + box.height / 2)
    await move(0.5)
    await page.mouse.down()
    await move(1.05)
    assert.ok(await play.isVisible())
    assert.equal(await time.inputValue(), '1')
    assert.match(await main.locator('output').innerText(), /y = 2,8573/)
    await move(-0.05)
    assert.equal(await time.inputValue(), '0')
    assert.match((await main.locator('canvas').getAttribute('aria-label'))!, /t = 0, y = 1/)
    await page.mouse.up()
    await time.fill('0.5')
    assert.ok(Math.abs(Number(await bar.inputValue()) - 1.471774 / 3) < 1e-6)
    await bar.press('ArrowRight')
    assert.equal(await time.inputValue(), '0.51')
    await main.getByRole('button', { name: 'Исходное значение' }).click()
    assert.equal(await time.inputValue(), '0.5')

    await page.goto(root + graphUrl('wave'))
    const wave = main.locator('[data-surface="wave"]')
    const cycle = wave.getByRole('slider', { name: /Время/ })
    for (const [from, to] of [
      ['0.25', '0.5'],
      ['1.75', '1.5'],
    ]) {
      await cycle.fill(from)
      const bounds = (await bar.boundingBox())!
      const y = bounds.y + bounds.height / 2
      await page.mouse.move(bounds.x + bounds.width * 0.85, y)
      await page.mouse.down()
      await page.mouse.move(bounds.x, y)
      assert.equal(await cycle.inputValue(), '1')
      await page.mouse.move(bounds.x + bounds.width / 2, y)
      await page.mouse.up()
      assert.equal(await cycle.inputValue(), to)
    }
  } finally {
    await browser.close()
  }
})

test('Шкала высоты меняет шаг и плоскость сечения', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    for (const route of [graphUrl('search'), '#/l9/lab']) {
      await page.goto(pathToFileURL('dist/index.html').href + route)
      const main = page.locator('main')
      const bar = main.getByRole('slider', { name: /^Цветовая шкала/ })
      const step = main.getByRole('slider', { name: 'Шаг', exact: true })
      await bar.press('End')
      assert.equal(await step.inputValue(), '0')
      await bar.press('Home')
      assert.equal(await step.inputValue(), '3')
      await main.getByRole('button', { name: 'Сечение', exact: true }).click()
      const level = main.getByRole('slider', { name: 'Высота сечения' })
      await bar.click()
      assert.equal(await level.inputValue(), '0')
      assert.match(await main.getByRole('status').innerText(), /седловой точке/)
      await bar.press('ArrowUp')
      assert.equal(await level.inputValue(), '0.05')
      assert.equal(await main.getByRole('status').innerText(), 'Одна замкнутая линия')
      if (route === graphUrl('search')) {
        assert.ok(await step.isHidden())
        assert.ok(await main.getByRole('img', { name: /Линии уровня на плоскости/ }).isVisible())
        await main.getByRole('button', { name: 'Сечение', exact: true }).click()
      }
      assert.equal(await step.inputValue(), '3')
    }
  } finally {
    await browser.close()
  }
})

test('Масштаб поверхности управляется слева и сохраняется при смене ракурса', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/graphs/gaussian')
    const main = page.locator('main')
    const canvas = main.locator('canvas')
    const slider = main.getByRole('slider', { name: 'Масштаб графика' })
    const button = (name: string) => main.getByRole('button', { name, exact: true })
    await slider.waitFor()
    const track = (await slider.boundingBox())!
    assert.ok(track.height > track.width && track.x + track.width <= (await canvas.boundingBox())!.x + 1)
    assert.equal(await slider.inputValue(), '100')
    await button('Приблизить').click()
    await slider.press('ArrowUp')
    await button('Вид сверху').click()
    assert.equal(await slider.inputValue(), '111')
    await slider.press('End')
    assert.ok(await button('Приблизить').isDisabled())
    await button('Перемещать график').click()
    await button('Вернуть масштаб 100 %').click()
    assert.equal(await slider.inputValue(), '100')
    assert.equal(await button('Вид сверху').getAttribute('aria-pressed'), 'true')
    await button('Отдалить').click()
    assert.equal(await slider.inputValue(), '90')
    await slider.press('Home')
    assert.ok(await button('Отдалить').isDisabled())
    await canvas.press('Home')
    assert.equal(await slider.inputValue(), '100')
    assert.equal(await button('Вид сверху').getAttribute('aria-pressed'), 'false')
  } finally {
    await browser.close()
  }
})

test('В главе 9 сечение проходит через седло, а на печати видны линии уровня', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l9/lab')
    const main = page.locator('main')
    const surface = main.locator('canvas')
    const plot = main.getByRole('img', { name: 'Линии уровня и пути к минимумам' })
    await surface.waitFor()
    assert.ok(await plot.isHidden())
    await main.getByRole('button', { name: 'Сечение', exact: true }).click()
    const level = main.getByRole('slider', { name: 'Высота сечения' })
    const status = main.getByRole('status')
    assert.equal(await status.innerText(), 'Две замкнутые линии')
    for (let i = 0; i < 10; i++) await level.press('ArrowRight')
    assert.equal(await level.inputValue(), '0')
    assert.match(await status.innerText(), /пересекаются в седловой точке/)
    await level.press('ArrowRight')
    assert.equal(await status.innerText(), 'Одна замкнутая линия')
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: 900 })
      const fits = await surface.evaluate((el) => {
        const card = el.closest('section')!
        const box = el.getBoundingClientRect()
        return card.scrollWidth <= card.clientWidth + 1 && box.left >= 0 && box.right <= innerWidth
      })
      assert.ok(fits, String(width))
    }

    await page.emulateMedia({ media: 'print' })
    assert.ok(await surface.isHidden())
    assert.ok(await plot.isVisible())
    await page.emulateMedia({ media: 'screen' })
    assert.ok(await surface.isVisible())
    await main.getByRole('radiogroup', { name: 'Вид графика' }).getByText('2D').click()
    assert.ok(await surface.isHidden())
    assert.ok(await plot.isVisible())
  } finally {
    await browser.close()
  }
})

// Синтетический буфер не перезаписывает данные пользователя при запуске тестов.
function copySelection(locator: Locator, useExisting = false) {
  return locator.evaluate((el, existing) => {
    const selection = document.getSelection()!
    if (!existing) selection.selectAllChildren(el)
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
  }, useExisting)
}

test('Переносы при чтении и копировании', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 840 } })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l2')
    const word = page.locator('article b').filter({ hasText: /^квазилинейном$/ })
    await word.waitFor()
    await page.evaluate(() => document.fonts.ready)

    // Задаём ширину одного слова, чтобы проверка не зависела от соседних строк.
    const lines = await word.evaluate((el) => {
      el.style.cssText = 'display:block; width:7ch; overflow-wrap:normal'
      return el.clientHeight / parseFloat(getComputedStyle(el).lineHeight)
    })
    const visibleHyphens = () =>
      word
        .locator('[data-shy]')
        .evaluateAll((marks) => marks.filter((el) => el.getBoundingClientRect().width > 0).length)
    assert.ok(lines > 1.5)
    assert.equal(await visibleHyphens(), Math.round(lines) - 1)
    assert.deepEqual(await copySelection(word), {
      handled: true,
      unchanged: true,
      plain: 'квазилинейном',
      html: 'квазилинейном',
    })
    await word.evaluate((el) => {
      const end = el.lastChild!
      getSelection()!.setBaseAndExtent(el.firstChild!, 1, end, end.textContent!.length - 1)
    })
    assert.equal((await copySelection(word, true)).plain, 'вазилинейно')
    await word.evaluate((el) => el.removeAttribute('style'))
    await page.setViewportSize({ width: 1440, height: 900 })
    assert.equal(await visibleHyphens(), 0)
    assert.equal((await copySelection(word)).plain, 'квазилинейном')

    const mixed = await copySelection(word.locator('..'))
    assert.match(
      mixed.plain,
      /^В квазилинейном уравнении .* от u и производных более низких порядков\.$/,
    )
    assert.match(mixed.html, /<b>квазилинейном<\/b> уравнении/)
    assert.doesNotMatch(mixed.html, /data-shy|&shy;|\u00ad|katex/)
    // Термин встречается в теории и в кратком повторении к экзамену.
    await waitForMaterial(page)
    const compound = page.locator('article b').filter({ hasText: /^начально-краевой задаче$/ })
    assert.equal(await compound.count(), 2)
    for (const occurrence of await compound.all()) {
      assert.equal((await copySelection(occurrence)).plain, 'начально-краевой задаче')
    }
    assert.equal(await page.locator(':is(code, pre, .katex) [data-shy]').count(), 0)
    await page.emulateMedia({ media: 'print' })
    assert.equal(
      await word
        .locator('[data-shy]')
        .first()
        .evaluate((el) => getComputedStyle(el, '::after').content),
      'none',
    )
  } finally {
    await browser.close()
  }
})

test('Строки словаря заполняют колонку без коротких окончаний', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 900 },
      deviceScaleFactor: 1.5,
      reducedMotion: 'reduce',
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/notation')
    const guide = page.locator('#notation-guide p').filter({ hasText: /^Буквы T/ })
    await guide.waitFor()
    await waitForMaterial(page)
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await guide.evaluate((el) => getComputedStyle(el).textAlign), 'justify')

    const cells = page.locator('td:nth-child(3)').filter({
      hasText:
        /^(Косинус угла x равен|В паре с ± знак|Первое положительное число мало|Правая часть раскрывает|Один порог N|Знак отделяет вывод)/,
    })
    assert.equal(await cells.count(), 6)
    for (const width of [1920, 390, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
      const paragraphs = await cells.locator(':scope > div').evaluateAll((blocks) =>
        blocks.map((block) => {
          // Измеряем относительно всей ячейки, включая возможный отступ у текста.
          const box = block.getBoundingClientRect()
          const range = document.createRange()
          range.selectNodeContents(block)
          const ends = new Map<number, number>()
          for (const rect of range.getClientRects()) {
            if (rect.width) ends.set(rect.top, Math.max(ends.get(rect.top) ?? 0, rect.right))
          }
          return {
            text: block.textContent,
            main: !block.previousElementSibling,
            lines: [...ends.values()].map((right) => (right - box.left) / box.width),
          }
        }),
      )
      assert.equal(paragraphs.filter((p) => p.main).length, 6)
      for (const { text, main, lines } of paragraphs) {
        assert.ok(Math.max(...lines) <= 1.01, text)
        if (lines.length > 1) assert.ok(lines.at(-1)! > 0.2, text)
        if (main && width === 1920) {
          assert.ok(lines.length <= 3, text)
          assert.ok(Math.min(...lines.slice(0, -1)) >= 0.96, text)
          assert.ok(lines.at(-1)! > 0.45, text)
        }
      }
    }
    const signs = cells
      .filter({ hasText: /^В паре с ± знак/ })
      .locator('div')
      .first()
    const copy = await copySelection(signs)
    assert.equal(copy.plain, await signs.textContent())
    assert.equal(copy.html, copy.plain)
    assert.match(copy.plain, /либо оба нижних знака\.$/)
  } finally {
    await browser.close()
  }
})

test('Ширина текста в консоли', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    await page.goto(root + '#/l1')
    const rail = page.getByRole('navigation', { name: 'Содержание' })
    const paragraph = page.locator('main article p').first()
    await rail.waitFor()
    for (const width of [320, 390, 1100, 1440, 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 })
      const box = (await paragraph.boundingBox())!
      const nav = (await rail.boundingBox())!
      const viewport = await page.evaluate(() => document.documentElement.offsetWidth)
      assert.ok(nav.x + nav.width <= box.x, 'Содержание не перекрывает текст при ' + width)
      assert.ok(box.x + box.width < viewport)
      if (width <= 390) assert.ok(box.width >= viewport - 55)
      if (width === 1440) assert.ok(box.width >= 960)
      if (width >= 1920) assert.ok(box.width > 1120 && box.width < 1160)
    }
    await page.goto(root + '#/l1/sources')
    const documentText = page
      .getByRole('article', { name: 'Материалы преподавателя' })
      .locator('p')
      .first()
    await documentText.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const measure = await documentText.evaluate((el) => {
      const unit = document.createElement('span')
      unit.style.cssText = 'display:inline-block; width:1ch'
      el.append(unit)
      const width = el.clientWidth / unit.getBoundingClientRect().width
      unit.remove()
      return width
    })
    assert.ok(measure >= 89 && measure <= 91)
  } finally {
    await browser.close()
  }
})

test('Система из работы 2 сохраняет размер и восстанавливается после расширения окна', async () => {
  const browser = await openBrowser()
  try {
    // При первой загрузке ширина формулы меняется после получения шрифтов KaTeX.
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1024, height: 900 },
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l2/solution')
    const system = page
      .locator('#practice .katex-display')
      .filter({ has: page.locator('annotation', { hasText: '\\partial^2 y' }) })
      .locator('.katex-html')
    await system.waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const [width, media = 'screen'] of [
      [1024],
      [1600],
      [1024],
      [320],
      [794, 'print'],
      [320],
      [1600],
    ] as const) {
      await page.emulateMedia({ media })
      await page.setViewportSize({ width, height: 900 })
      const { initial, final, available, fullSize } = await system.evaluate(async (html) => {
        const part = html.querySelector(':scope > .katex-base')!
        const line = html.closest('.katex-display')!.parentElement!.parentElement!
        const button = line.querySelector('button')!
        const css = getComputedStyle(line)
        const measure = () => part.getBoundingClientRect().width
        // После первой подгонки изменение высоты строки снова вызывает ResizeObserver.
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
        const initial = measure()
        for (let i = 0; i < 8; i++) await new Promise(requestAnimationFrame)
        const reserved = button.offsetWidth ? button.offsetWidth + parseFloat(css.columnGap) : 0
        return {
          initial,
          final: measure(),
          available: line.clientWidth - parseFloat(css.paddingRight) - reserved,
          fullSize: getComputedStyle(html).fontSize === getComputedStyle(html.parentElement!).fontSize,
        }
      })
      assert.ok(Math.abs(final - initial) < 1, width + ' px, ширина системы ' + initial + ' → ' + final)
      assert.ok(final <= available + 1, width + ' px')
      if (width === 1600 || media === 'print') assert.ok(fullSize, media + ' ' + width)
      else assert.ok(final >= available * 0.95, width + ' px')
    }
  } finally {
    await browser.close()
  }
})

test('Формулы в главе и словаре видны целиком без прокрутки', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    for (const [route, expression] of [
      ['l1', '2n+1'],
      ['notation', '\\underbrace{x+y}'],
      ['l5/solution', '\\begin{array}{ccc|c}'],
      ['l2/sources', '\\partial^{k}u'],
      ['l2', '=\\chi(x,t)'],
    ]) {
      await page.goto(root + '#/' + route)
      const math = page
        .locator('main .katex')
        .filter({
          has: page.locator('annotation', { hasText: expression }),
        })
        .first()
      await math.waitFor()
      await page.evaluate(() => document.fonts.ready)
      for (const width of [1600, 1366, 320, 1024, 1600]) {
        await page.setViewportSize({ width, height: 900 })
        // При переносе строк aligned React заменяет разметку формулы.
        await page.evaluate(async () => {
          for (let i = 0; i < 5; i++) await new Promise(requestAnimationFrame)
        })
        const visible = await math.evaluate(async (el, wide) => {
          const html = el.querySelector('.katex-html')!
          const size = getComputedStyle(html).fontSize
          for (let i = 0; i < 5; i++) {
            await new Promise(requestAnimationFrame)
            if (getComputedStyle(html).fontSize !== size) return false
          }
          if (wide && size !== getComputedStyle(el).fontSize) return false
          const box = el.closest('td') ?? el.closest('.katex-display')!.parentElement!.parentElement!
          const bounds = box.getBoundingClientRect()
          for (let node: Element | null = el; node; node = node.parentElement) {
            const css = getComputedStyle(node)
            if (css.overflowX !== 'visible' || css.overflowY !== 'visible') return false
            if (node === box) break
          }
          const parts = [...el.querySelectorAll('.katex-html > .katex-base')]
          return (
            parts.length > 0 &&
            parts.every((part) => {
              const r = part.getBoundingClientRect()
              return (
                r.width > 0 &&
                r.left >= bounds.left - 1 &&
                r.right <= bounds.right + 1 &&
                r.top >= bounds.top - 1 &&
                r.bottom <= bounds.bottom + 1 &&
                r.right <= innerWidth
              )
            })
          )
        }, width === 1600)
        assert.ok(visible, route + ' ' + width)
      }
    }
  } finally {
    await browser.close()
  }
})

test('Копирование формул в консоли', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l10')
    const formula = page.locator('main .katex-display .katex').first()
    const expected = 'min cᵀx, Ax = b, x ≥ 0.'
    // В браузере границы выделения могут лежать внутри видимой части KaTeX.
    const single = await copySelection(formula.locator('.katex-html'))
    assert.equal(single.plain, expected)
    assert.equal(single.html, expected)
    assert.ok(single.handled && single.unchanged)
    assert.equal((await copySelection(page.locator('main h1'))).handled, false)
  } finally {
    await browser.close()
  }
})

test('Отдельные обозначения выделены цветом, кнопки есть только у формул', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l2')
    const first = page.locator('main p').filter({ hasText: 'Порядок производной равен' }).first()
    const second = page.locator('main p').filter({ hasText: 'Порядком уравнения' }).first()
    await first.waitFor()
    await waitForMaterial(page)
    assert.equal(await first.locator('[data-formula-copy]').count(), 0)
    assert.deepEqual(await first.locator('[data-notation] annotation').allTextContents(), [
      'u_{xxt}',
      'x',
      't',
    ])
    assert.deepEqual(await second.locator('[data-notation] annotation').allTextContents(), ['m', 'u'])
    assert.equal(await second.locator('[data-formula-copy]').count(), 2)
    assert.ok(
      await first.evaluate((p) =>
        [...p.querySelectorAll('.katex')].every(
          (el) => getComputedStyle(el).color !== getComputedStyle(p).color,
        ),
      ),
    )
    assert.match((await copySelection(first)).plain, /по x и одним по t\./)
    assert.ok(
      (await page.locator('main [data-notation] annotation').allTextContents()).includes('\\tau'),
    )
  } finally {
    await browser.close()
  }
})

test('Обозначения и примеры в списке выделены одинаково и без кнопок', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l1')
    const list = page.locator('main dl[aria-label="Обозначения"]').filter({
      hasText: 'два вектора одного пространства',
    })
    await list.waitFor()
    assert.equal(await list.locator('[data-formula-copy]').count(), 0)
    assert.deepEqual(await list.locator('[data-notation] annotation').allTextContents(), [
      'x,y',
      'x=(3,4)',
      'y=(0,0)',
      '(x,x)',
      '3^2+4^2=25',
      String.raw`\|x\|,\ \rho(x,y)`,
      'y=0',
      '5',
    ])
    const styles = await list.locator('.katex').evaluateAll((items) =>
      items.map((item) => {
        const { color, fontWeight } = getComputedStyle(item)
        return color + ' ' + fontWeight
      }),
    )
    assert.equal(new Set(styles).size, 1)
    assert.match((await copySelection(list)).plain, /3² \+ 4² = 25/)
    const display = list.locator('..').locator('[data-formula-copy] + * .katex-display')
    assert.equal(await display.count(), 1)
  } finally {
    await browser.close()
  }
})

function mockClipboard() {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async (s: string) => (document.body.dataset.copied = s) },
  })
}

test('Каждое граничное условие копируется отдельно', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.addInitScript(mockClipboard)
    await page.goto(pathToFileURL('dist/index.html').href + '#/l2')
    const table = page.getByRole('table', { name: 'Граничные условия' })
    await table.waitFor()
    assert.equal(await table.getByRole('button').count(), 3)
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 })
      for (const [name, expected] of [
        ['Дирихле', 'u|_S = μ(x, t)'],
        ['Нейман', '((∂u)/(∂n))|_S = ν(x, t)'],
        ['Робен', '((∂u)/(∂n) + hu)|_S = χ(x, t)'],
      ]) {
        const row = table.getByRole('row').filter({ hasText: name })
        await row.getByRole('button').click()
        assert.equal(await page.locator('body').getAttribute('data-copied'), expected)
      }
    }
    await page.emulateMedia({ media: 'print' })
    assert.equal(await table.locator('.katex:visible').count(), 3)
    assert.equal(await table.locator('[data-formula-copy]:visible').count(), 0)
  } finally {
    await browser.close()
  }
})

test('Выделение части формулы и копирование целиком по значку', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.addInitScript(mockClipboard)
    await page.goto(pathToFileURL('dist/index.html').href + '#/l10')
    const formula = page.locator('main .katex-display .katex-html').first()
    await formula.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await formula.locator('.mop').click()
    assert.ok(await page.evaluate(() => getSelection()!.isCollapsed))
    assert.equal(await page.locator('body').getAttribute('data-copied'), null)

    // Проверяем настоящее выделение мышью в обе стороны, включая верхний индекс.
    const letter = (s: string) =>
      formula
        .locator('.mathnormal')
        .filter({ hasText: new RegExp('^' + s + '$') })
        .first()
    for (const [left, right, expected, reverse] of [
      ['c', 'x', 'cᵀx', false],
      ['A', 'b', 'Ax = b', true],
    ] as const) {
      const a = (await letter(left).boundingBox())!
      const b = (await letter(right).boundingBox())!
      const start = [a.x + 1, a.y + a.height / 2] as const
      const end = [b.x + b.width - 1, b.y + b.height / 2] as const
      await page.mouse.move(...(reverse ? end : start))
      await page.mouse.down()
      await page.mouse.move(...(reverse ? start : end), { steps: 8 })
      await page.mouse.up()
      const result = await copySelection(formula, true)
      assert.equal(result.plain, expected)
      assert.equal(result.html, expected)
      assert.ok(result.unchanged)
      await page.evaluate(() => getSelection()!.removeAllRanges())
    }

    const button = page.getByRole('button', { name: 'Копировать формулу целиком' }).first()
    assert.ok((await button.boundingBox())!.x < (await formula.boundingBox())!.x)
    await button.click()
    assert.equal(await page.locator('body').getAttribute('data-copied'), 'min cᵀx, Ax = b, x ≥ 0.')
    const variable = page.locator('main dt').first()
    assert.equal(await variable.locator('[data-formula-copy]').count(), 0)
    assert.equal((await copySelection(variable)).plain, 'xⱼ')

    await page.mouse.move(0, 0)
    await page.goto(pathToFileURL('dist/index.html').href + '#/l10/solution')
    const paragraph = page.locator('main p').filter({ hasText: 'Минимизируем' }).first()
    const buttons = paragraph.locator('[data-formula-copy]')
    await paragraph.waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await buttons.count(), 4)
    for (const width of [1366, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const onLeft = await buttons.evaluateAll((items) =>
        items.every((button) => {
          const style = getComputedStyle(button)
          const icon = button.getBoundingClientRect()
          const math = button.nextElementSibling!.getBoundingClientRect()
          return (
            style.opacity === '1' &&
            style.visibility === 'visible' &&
            style.pointerEvents !== 'none' &&
            icon.width > 0 &&
            icon.right <= math.left &&
            icon.bottom > math.top &&
            icon.top < math.bottom
          )
        }),
      )
      assert.ok(onLeft, 'Кнопки видны слева от формул без наведения при ширине ' + width)
    }
    await buttons.first().click()
    assert.equal(await page.locator('body').getAttribute('data-copied'), 'f = x² + 2y² + 2z² + 1')
    await page.emulateMedia({ media: 'print' })
    assert.equal(await page.locator('[data-formula-copy]:visible').count(), 0)
  } finally {
    await browser.close()
  }
})

test('Структура формул в буфере обмена', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage()
    await page.goto(pathToFileURL('dist/index.html').href + '#/notation')
    const main = page.locator('main')
    await main.waitFor()
    const examples = [
      [String.raw`x_{i+1}^2\le 10^{-3}`, 'xᵢ₊₁² ≤ 10⁻³'],
      [String.raw`\frac{a+b}{c-d}=\sqrt{x^2+y^2}`, '(a + b)/(c − d) = √(x² + y²)'],
      [String.raw`\sum_{i=1}^{n} x_i`, '∑ᵢ₌₁ⁿ xᵢ'],
      [String.raw`\bar{x}\in\mathbb R,\quad f''(0)\ne0`, 'x̄ ∈ ℝ, f″(0) ≠ 0'],
      [String.raw`\chi^2_{\text{кр}}\approx 3{,}84`, 'χ_(кр)² ≈ 3,84'],
      [String.raw`A=\begin{pmatrix}1&2\\3&4\end{pmatrix}`, 'A = (1, 2; 3, 4)'],
      [String.raw`\tfrac34 x^2\ne\frac{3}{4x^2}`, '(3/4)x² ≠ 3/(4x²)'],
      [String.raw`{\frac{a}{b}}^2 + \sqrt[3]{\frac{x}{y}}`, '(a/b)² + ∛(x/y)'],
      [String.raw`\int_0^1 x\,dx=\frac12`, '∫₀¹ x dx = 1/2'],
      [String.raw`\begin{cases}a,&x<0,\\b,&x\ge0.\end{cases}`, '{a, x < 0; b, x ≥ 0.}'],
      [String.raw`x=1\\y=2,\\z=3`, 'x = 1; y = 2, z = 3'],
    ]
    const inline =
      '<p><b>Оценка</b> ' +
      katex.renderToString('c^Tx\\ge y^Tb') +
      ' при ' +
      katex.renderToString('A^Ty\\le c') +
      '.</p>'
    await main.evaluate(
      (el, html) => {
        const fixture = document.createElement('section')
        fixture.id = 'examples'
        fixture.innerHTML = html
        el.append(fixture)
      },
      inline + examples.map(([src]) => '<p>' + katex.renderToString(src) + '</p>').join(''),
    )
    const block = page.locator('#examples')
    const result = await copySelection(block)
    assert.equal(
      result.plain,
      'Оценка cᵀx ≥ yᵀb при Aᵀy ≤ c.\n' + examples.map(([, expected]) => expected).join('\n'),
    )
    assert.match(result.html, /<b>Оценка<\/b> cᵀx ≥ yᵀb при Aᵀy ≤ c\./)
    assert.doesNotMatch(result.html, /katex|annotation|<math/)
    assert.equal(await block.locator('.katex').count(), examples.length + 2)

    // Начало и конец выделения попадают внутрь разных формул.
    const phrase = block.locator('p').first()
    await phrase.evaluate((el) => {
      const [a, b] = el.querySelectorAll('.katex-html')
      const from = a.querySelector('.mrel')!.firstChild!
      const to = b.querySelector('.mrel')!.firstChild!
      getSelection()!.setBaseAndExtent(from, 0, to, 0)
    })
    const clipped = await copySelection(phrase, true)
    assert.equal(clipped.plain, '≥ yᵀb при Aᵀy')
    assert.equal(clipped.html, clipped.plain)

    for (const [source, selector, expected] of [
      [String.raw`y=\sqrt[3]{x^2+y^2}`, '.sqrt', '∛(x² + y²)'],
      [String.raw`y=\frac{a+b}{c-d}`, '.mfrac', '(a + b)/(c − d)'],
      [String.raw`A=\begin{pmatrix}1&2\\3&4\end{pmatrix}`, '.mtable', '1, 2; 3, 4'],
    ]) {
      await phrase.evaluate((el, html) => (el.innerHTML = html), katex.renderToString(source))
      assert.equal((await copySelection(phrase.locator('.katex-html ' + selector))).plain, expected)
    }
  } finally {
    await browser.close()
  }
})

test('Во вкладке браузера видны краткие названия глав, при печати — полные', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    for (const [route, title, tabTitle = title] of [
      ['l1', 'Функциональный анализ'],
      ['l2', 'Уравнения математической физики', 'Уравнения матфизики'],
      ['l3/solution', 'Теория вероятностей'],
      ['notation', 'Словарь нотации'],
      ['exam', 'Случайные процессы и оценки'],
      ['exam/parallel', 'Комплексы программ'],
    ]) {
      await page.goto(root + '#/' + route)
      const heading = page.getByRole('heading', { level: 1, name: title, exact: true })
      await heading.waitFor({ state: 'attached' })
      assert.equal(await page.title(), tabTitle, route)
      assert.equal(await page.locator('main header h1').count(), 0, route)
      assert.ok(await heading.evaluate((el) => el.clientHeight <= 1 && el.clientWidth <= 1), route)
      assert.ok(await page.locator('main article h2').first().isVisible(), route)
      await page.emulateMedia({ media: 'print' })
      assert.ok(await heading.evaluate((el) => el.clientHeight > 1 && el.clientWidth > 1), route)
      assert.equal(await page.locator('main > header:visible').count(), 0, route)
      await page.emulateMedia({ media: 'screen' })
    }
  } finally {
    await browser.close()
  }
})

test('Панели лекций и словаря выровнены', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const positions = new Map<number, number[]>()
    for (const [route, name] of [
      ['l2/sources', 'Материалы главы'],
      ['notation', 'Обозначения'],
    ]) {
      await page.goto(root + '#/' + route)
      const tabs = page.getByRole('radiogroup', { name, exact: true })
      await tabs.waitFor()
      await page.evaluate(() => document.fonts.ready)
      for (const width of [320, 768, 1366, 1920]) {
        await page.setViewportSize({ width, height: 900 })
        await page.locator('aside nav').waitFor({ state: width <= 960 ? 'hidden' : 'visible' })
        // Слева в широкой шапке главы стоят документы, на телефоне — вкладки главы.
        const first =
          route === 'l2/sources' && width >= 768
            ? page.getByRole('radiogroup', { name: 'Документ', exact: true })
            : tabs
        const { x, y, height } = (await first.boundingBox())!
        const position = [x, y]
        if (width >= 768) position.push(height)
        if (route === 'l2/sources') positions.set(width, position)
        else assert.deepEqual(position, positions.get(width), name + ' ' + width)
      }
    }
  } finally {
    await browser.close()
  }
})

test('Шапки глав сохраняют положение вкладок и кнопок', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const header = page.locator('main > header')
    const appearance = (control: Locator) =>
      control.evaluate((el) => {
        const { color, fontFamily, fontSize, fontWeight, borderRadius } = getComputedStyle(el)
        return { color, fontFamily, fontSize, fontWeight, borderRadius, height: el.clientHeight }
      })
    await page.setViewportSize({ width: 1920, height: 900 })
    await page.goto(root + '#/map')
    const sample = await appearance(page.getByRole('link', { name: 'Программа экзамена (PDF)' }))
    const positions = new Map<string, number[]>()
    // В зависимости от главы перед «Нотацией» стоят от двух до пяти вкладок.
    for (const n of [1, 2, 6, 12]) {
      await page.goto(root + '#/l' + n)
      await page
        .locator(`aside nav a[aria-current="page"][href="${link(n)}"]`)
        .waitFor({ state: 'attached' })
      for (const tab of await header.locator('nav label').all()) {
        await tab.click()
        await tab.locator('input:checked').waitFor({ state: 'attached' })
        await page.evaluate(() => document.fonts.ready)
        const mode = await tab.locator('input').inputValue()
        const hasVariant = n > 1 && (mode === 'solution' || mode === 'lab')
        assert.doesNotMatch(await header.innerText(), /Вариант 2/, page.url())
        const variant = page
          .locator('#practice > h2:visible, [data-lab] > h2:visible')
          .getByText('Вариант 2', { exact: true })
        assert.equal(await variant.count(), hasVariant ? 1 : 0, page.url())
        for (const width of [320, 390, 768, 1280, 1366, 1536, 1920]) {
          await page.setViewportSize({ width, height: 900 })
          // После изменения ширины React переносит список глав в мобильное меню и обратно.
          await page.locator('aside nav').waitFor({ state: width <= 960 ? 'hidden' : 'visible' })
          const layout = await header.evaluate((h) => {
            const box = h.getBoundingClientRect()
            const controls = h.querySelectorAll<HTMLElement>(
              'nav label, [aria-label="Действия главы"] :is(button, a)',
            )
            const tabs = [...h.querySelectorAll<HTMLElement>('label > span')].filter(
              (s) => s.clientWidth,
            )
            const nav = h.querySelector('nav')!
            const navBox = nav.getBoundingClientRect()
            const docs = [...h.querySelectorAll('[role="radiogroup"][aria-label="Документ"], summary')]
              .find((el) => el.clientWidth)
              ?.getBoundingClientRect()
            const actions = h.querySelector('[aria-label="Действия главы"]')!.getBoundingClientRect()
            const labels = [...nav.querySelectorAll('label')]
            const active = nav.querySelector('input:checked')!.closest('label')!.getBoundingClientRect()
            const plate = nav.querySelector('[role="radiogroup"] > span')!.getBoundingClientRect()
            return {
              tabCount: labels.length,
              rows: new Set(labels.map((label) => label.getBoundingClientRect().top)).size,
              navFits: nav.scrollWidth <= nav.clientWidth + 1,
              aligned:
                Math.abs(plate.top - active.top) < 1 && Math.abs(plate.height - active.height) < 1,
              height: box.height,
              navLeft: navBox.left - box.left,
              navTop: navBox.top - box.top,
              docsLeft: docs && docs.left - box.left,
              docsBeforeNav: docs && docs.right < navBox.left && docs.top < navBox.bottom,
              docsBelowNav: docs && docs.top >= navBox.bottom,
              actionsFit: actions.top >= navBox.bottom || actions.left >= navBox.right,
              fits: h.scrollWidth <= h.clientWidth + 1,
              pads: tabs.flatMap((s) => {
                const css = getComputedStyle(s)
                return [parseFloat(css.paddingLeft), parseFloat(css.paddingRight)]
              }),
              items: [...controls].map((el) => {
                const r = el.getBoundingClientRect()
                const nav = el.closest('nav')
                const x = r.x + (nav?.scrollLeft ?? 0)
                const name = el.getAttribute('aria-label') ?? el.innerText
                const key = nav
                  ? name + ':' + [...nav.querySelectorAll<HTMLElement>('label')].indexOf(el)
                  : name
                const edge = nav ? nav.getBoundingClientRect().left + nav.scrollWidth : box.right
                const fits = r.width > 0 && x >= box.left && x + r.width <= edge + 1
                return { name: key, rect: [x, r.y, r.width, r.height], fits }
              }),
            }
          })
          const where = `${width} px ${page.url()}`
          assert.ok(layout.navFits, where)
          assert.equal(layout.rows, width <= 390 && n !== 12 ? 2 : 1, where)
          assert.ok(layout.aligned, where)
          assert.ok(layout.fits, where)
          assert.ok(layout.actionsFit, where)
          if (width <= 390) assert.equal(layout.navLeft, 0, where)
          if (mode === 'sources' && n !== 12) {
            assert.equal(layout.docsLeft, 0, where)
            assert.ok(width >= 768 ? layout.docsBeforeNav : layout.docsBelowNav, where)
          } else assert.equal(layout.docsLeft, undefined, where)
          assert.equal(layout.navTop, 0, where)
          if (width >= 1280) assert.equal(layout.height, sample.height, where)
          if (width >= 1366 && mode === 'sources' && n !== 12) {
            const expected = chapterFiles(n).map((file) => file.title)
            const docs = header.getByRole('radiogroup', { name: 'Документ', exact: true })
            const names = await docs
              .getByRole('radio')
              .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))
            assert.deepEqual(names, expected, where)
            assert.equal(layout.pads.length, 2 * (layout.tabCount + expected.length), where)
          }
          assert.ok(layout.pads.length && Math.min(...layout.pads) >= 8, where)
          assert.equal(new Set(layout.pads).size, 1, where)
          for (const { name, rect, fits } of layout.items) {
            assert.ok(fits, where + ' ' + name)
            // При смене режима в главе место под документы остаётся свободным.
            const group: number = name === 'Печать всей главы' ? layout.rows : layout.tabCount
            const key = `${width} ${group} ${name}`
            if (positions.has(key)) assert.deepEqual(rect, positions.get(key), where + ' ' + name)
            else positions.set(key, rect)
          }
        }
      }
      const print = header.getByRole('button', { name: 'Печать всей главы', exact: true })
      assert.deepEqual(await appearance(print), sample)
      assert.ok(await print.getByText('PDF', { exact: true }).isVisible())
    }
  } finally {
    await browser.close()
  }
})

test('Статика', () => {
  assert.deepEqual(readdirSync('dist'), ['index.html', 'materials', 'print', 'sheets'])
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

// Фиксируем первый кадр без зависимости от скорости браузера и длительности расчётов.
async function openFirstFrame(page: Page, route: string) {
  const time = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({ time })
  await page.clock.pauseAt(new Date(time.getTime() + 60_000))
  await page.goto(pathToFileURL('dist/index.html').href + route)
}

test('Сетка меню занимает место подписи и сохраняет цвет и ширину после сброса', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 1428, height: 826 },
      deviceScaleFactor: 1.5,
    })
    await openFirstFrame(page, '#/map')
    const grid = page.locator('aside canvas')
    await grid.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.clock.runFor(64)
    const area = await grid.evaluate((el) => {
      const footer = el.parentElement!
      return { label: footer.textContent!.trim(), gap: footer.clientHeight - el.clientHeight }
    })
    assert.equal(area.label, '')
    assert.equal(area.gap, 0)
    assert.ok(await page.locator('aside nav a[href="#/programs/theory"]').isVisible())

    await grid.evaluate((el) => {
      const canvas = el as HTMLCanvasElement
      const ctx = canvas.getContext('2d')!
      ctx.reset()
      // След старого кадра за пределами ширины в CSS-пикселях.
      ctx.fillRect(canvas.width - 4, 0, 4, 4)
    })
    await page.clock.runFor(64)
    const edge = await grid.evaluate((el) => {
      const canvas = el as HTMLCanvasElement
      const ctx = canvas.getContext('2d')!
      const pixels = ctx.getImageData(canvas.width - 1, 0, 1, canvas.height).data
      return {
        cleared: pixels[3] === 0,
        blue: pixels.some((alpha, i) => i % 4 === 3 && alpha > 100 && pixels[i - 1] > pixels[i - 3]),
      }
    })
    assert.ok(edge.cleared)
    assert.ok(edge.blue)
  } finally {
    await browser.close()
  }
})

test('Главы открываются сверху', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await openFirstFrame(page, '#/l1')
    const chapters = page.locator('aside nav')
    const first = page.locator('main article')
    await first.locator('p').first().waitFor()
    assert.match((await first.textContent()) ?? '', /Связи между пространствами/)
    assert.equal(await first.locator('section').count(), 1)
    assert.ok(await page.getByRole('progressbar', { name: 'Загрузка материала' }).isVisible())
    await chapters
      .locator('a[href="#/probability/theory"]')
      .evaluate((link) => (link as HTMLElement).click())
    await chapters.locator('a[href="#/probability/theory"][aria-current="page"]').waitFor()
    assert.equal(await page.evaluate(() => window.scrollY), 0)
    assert.equal(await first.locator('section').count(), 1)
    assert.match((await first.textContent()) ?? '', /Испытанием/)
    const paragraph = await first.locator('p').first().elementHandle()
    await page.clock.resume()
    await waitForMaterial(page)
    assert.ok(await paragraph!.evaluate((p) => p.isConnected))
    assert.match((await first.textContent()) ?? '', /Случайные процессы и марковские цепи/)
    assert.doesNotMatch((await first.textContent()) ?? '', /Уточнения к лекции 1/)
    assert.equal(await first.locator('#practice').count(), 0)
  } finally {
    await browser.close()
  }
})

test('Загрузка продолжается только в выбранной вкладке', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await openFirstFrame(page, '#/l1')
    const select = (value: string) =>
      page
        .locator(`header input[value="${value}"]`)
        .evaluate((input) => (input as HTMLInputElement).click())
    const loading = page.getByRole('progressbar', { name: 'Загрузка материала' })
    await loading.waitFor()
    await select('sources')
    const material = page.getByRole('article', { name: 'Материалы преподавателя' })
    await material.waitFor()
    assert.equal(await material.locator('h2').count(), 1)
    assert.ok(await loading.isVisible())
    await select('2')
    await material.getByText(/Задачник по функциональному анализу/).waitFor()
    assert.ok(await loading.isVisible())
    await select('solution')
    await page.locator('#practice').waitFor()
    assert.ok(await material.isHidden())
    assert.equal(await page.locator('#sheets').count(), 0)
    await page
      .getByRole('button', { name: 'Листы PDF', exact: true })
      .evaluate((el) => (el as HTMLButtonElement).click())
    await page.clock.resume()
    await waitForMaterial(page)
    await page.waitForFunction(() => window.scrollY > 0)
    assert.equal(await page.locator('#sheets figure').count(), sheetPages[0])
    assert.equal(await page.locator('#practice [data-task]').count(), 3)
    assert.equal(await page.locator('article section').count(), 1)
    assert.ok(await material.isHidden())
    assert.ok(await page.locator('header input[value="solution"]').isChecked())
    const toc = page.getByRole('navigation', { name: 'Содержание' })
    assert.equal(await toc.locator(':scope > button').count(), 3 + 1 + sheetPages[0])
  } finally {
    await browser.close()
  }
})

function modelLinks(chapter: number, topic: Topic, id: ModelKey) {
  const links = [[topic.section, topic.title] as const, ...(topic.related ?? [])].map(([n, title]) => ({
    label: n + '. ' + title,
    href: `${link(chapter)}?graph=${id}` + (n === topic.section ? '' : '&section=' + n),
    target: `article [data-models~="${id}"][data-model-section="${n}"]`,
  }))
  function practice(mode: 'lab' | 'solution', title: string) {
    const scope = mode === 'lab' ? '[data-lab]' : '#practice'
    links.push({
      label: (mode === 'lab' ? 'Расчёт' : 'Решение') + ' · ' + title,
      href: `${link(chapter, mode)}?graph=${id}`,
      target: `${scope} [data-models~="${id}"]`,
    })
  }
  if (topic.solution) practice('solution', topic.solution)
  if (topic.practice) practice(...topic.practice)
  return links
}

test('Главы и вкладки галереи', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
    })
    const root = pathToFileURL('dist/index.html').href
    await page.goto(root + '#/map')
    const entry = page.locator('aside nav a[href="#/graphs"]')
    await entry.waitFor()
    assert.equal(await page.locator('main a[href^="#/graphs"]').count(), 0)
    await entry.click()
    const nav = page.getByRole('navigation', { name: 'Модели по главам', exact: true })
    await nav.waitFor()
    await page.locator('main figure[data-surface="length"]').waitFor()
    assert.equal(await entry.getAttribute('aria-current'), 'page')
    assert.equal(await nav.getByRole('link').count(), 12)
    assert.equal(
      await page
        .locator(
          'main a[href="#/map"], main a:is([href*="/theory"],[href*="/lab"],[href*="/solution"]):not([href*="?graph="])',
        )
        .count(),
      0,
    )
    for (const { chapter, topics, name, models: tabs } of sections) {
      const group = nav.locator('a[href="' + graphUrl(tabs[0]) + '"]')
      assert.equal(await group.locator('strong').innerText(), name)
      const prefix = 'Глава ' + chapter + '. '
      const heading = await group.locator('span').innerText()
      assert.ok(heading.startsWith(prefix) && heading.length > prefix.length)
      await group.click()
      await page.locator('main figure[data-surface="' + tabs[0] + '"]').waitFor()
      const choices = page
        .locator('main figure')
        .getByRole('radiogroup', { name: 'Модель', exact: true })
      const current = topics.filter((t) => !t.legacy)
      assert.deepEqual(
        tabs,
        current.flatMap((t) => t.models),
      )
      assert.equal(await choices.getByRole('radio').count(), tabs.length === 1 ? 0 : tabs.length)
      for (const topic of current) {
        for (const id of topic.models) {
          if (id !== tabs[0]) await choices.locator('label').nth(tabs.indexOf(id)).click()
          const figure = page.locator(`main figure[data-surface="${id}"]`)
          await figure.waitFor()
          assert.equal(page.url(), root + graphUrl(id))
          assert.equal(await nav.locator('[aria-current]').getAttribute('href'), graphUrl(tabs[0]))
          assert.equal(await figure.locator('figcaption h2').textContent(), graphTitle(id))
          const source = guides[id].source
          const header = await figure.locator('figcaption').innerText()
          const chapterLine = figure.locator('figcaption nav > a')
          const fullTitle = `${heading} · Тема ${topic.section}. ${topic.title}`
          assert.equal(await chapterLine.count(), 1, id)
          assert.equal(await chapterLine.textContent(), fullTitle, id)
          assert.doesNotMatch(header, /Учебный пример/, id)
          const sources = figure.locator('figcaption nav > div > span')
          assert.deepEqual(await sources.allTextContents(), source ? [source + ' · вариант 2'] : [], id)
          const { question, action, reason } = guides[id]
          const paragraphs = await figure.locator('p').allTextContents()
          for (const text of [question, action, reason]) {
            assert.ok(paragraphs.includes(text), id + ' · ' + text)
          }
          const links = figure.getByRole('navigation', { name: 'Связанные темы' }).getByRole('link')
          assert.deepEqual(
            await links.evaluateAll((items) =>
              items.map((el) => ({
                label: el.getAttribute('aria-label') ?? el.textContent,
                href: el.getAttribute('href'),
              })),
            ),
            modelLinks(chapter, topic, id).map(({ label, href }, i) => ({
              label: i === 0 ? fullTitle : label,
              href,
            })),
            id,
          )
          if (!isExperiment(id)) {
            await figure.locator('canvas').waitFor()
            assert.equal(
              await figure.getByRole('button', { name: /перелив|исходный ракурс/i }).count(),
              0,
            )
            assert.ok(await figure.getByRole('button', { name: 'Вид сверху' }).isVisible())
          } else {
            assert.ok((await figure.getByRole('img').count()) > 0, id)
          }
        }
      }
    }
  } finally {
    await browser.close()
  }
})

test('Ввод координат на всех графиках', async () => {
  const cases: Record<GraphKey, [string, string, string]> = {
    length: ['0,3', '0.4', 'ρ = 0,5'],
    sum: ['−0,3', '0.4', 'ρ = 0,7'],
    max: ['0,3', '-0.4', 'ρ = 0,4'],
    heat: ['0', '1', 'y = 1'],
    wave: ['π/6', 'π', 'u = −0,5'],
    cooling: ['pi/6', '0', 'u = 0,5'],
    potential: ['-1', '1/2', 'u = 0,75'],
    gaussian: ['1', '2', 'f = 0,176033'],
    statistics: ['-2', '5', 'Z = −2,828427'],
    residual: ['-1', '-1', 'r = 3,407887'],
    taylor: ['0.25', '0,25', 'E = 0'],
    roots: ['0', '1,5', 'F = 1,5'],
    minimum: ['1', '12', 'f = 4'],
    search: ['1', '1', 'f = −1'],
    constraints: ['2', '0', 'f = 7'],
    generations: ['1', '1', 'M = 1,333333'],
    first: ['50', '40', 'N₁′ = 40'],
    second: ['100', '50', 'N₂′ = 85'],
    cycles: ['0', '1', 'H = 1,436564'],
    production: ['1', '3', 'D = 9'],
    utility: ['1', '1', 'U = 1'],
  }
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 900 },
      reducedMotion: 'reduce',
    })
    for (const id of surfaces) {
      await page.goto(pathToFileURL('dist/index.html').href + graphUrl(id))
      const figure = page.locator('[data-surface="' + id + '"]')
      const editor = figure.getByRole('group', { name: 'Значение в точке' })
      const inputs = editor.getByRole('textbox')
      const [x, y, expected] = cases[id]
      await inputs.nth(0).fill(x)
      await inputs.nth(1).fill(y)
      assert.equal(await editor.locator('strong').innerText(), expected, id)
      assert.ok((await figure.locator('canvas').getAttribute('aria-label'))!.includes(expected), id)
      assert.ok(await figure.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), id)
      if (id === 'roots' || id === 'minimum') {
        const primary = id === 'roots' ? 'algorithm' : 'interval'
        const link = figure.getByRole('link', { name: 'К основной модели главы' })
        assert.equal(await link.getAttribute('href'), graphUrl(primary))
        await link.click()
        await page.locator(`main figure[data-surface="${primary}"]`).waitFor()
      }
      if (id === 'heat') {
        await figure.getByRole('slider', { name: 'Время t' }).fill('0.2')
        assert.equal(await editor.locator('strong').innerText(), expected)
        await inputs.nth(1).fill('1.01')
        assert.equal(await inputs.nth(1).getAttribute('aria-invalid'), 'true')
        assert.match(await editor.innerText(), /от 0 до 1/)
        assert.equal(await editor.locator('strong').innerText(), 'y = —')
      }
    }
  } finally {
    await browser.close()
  }
})

test('Связанные графики показывают одно и то же состояние модели', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 860 },
      reducedMotion: 'reduce',
    })
    const url = pathToFileURL('dist/index.html').href
    const figure = page.locator('main figure[data-surface]')
    await page.goto(url + graphUrl('heat'))
    const time = figure.getByRole('slider', { name: 'Время t', exact: true })
    for (const t of ['0', '1']) {
      await time.fill(t)
      assert.ok((await figure.innerText()).includes('Профиль температуры при t = ' + t))
      assert.ok((await figure.locator('canvas').getAttribute('aria-label'))!.includes('t = ' + t + ','))
    }

    await page.goto(url + modelEntry('algorithm', 3).href)
    const method = figure.getByRole('radiogroup', { name: 'Метод', exact: true })
    assert.equal(await method.getByRole('radio', { checked: true }).inputValue(), '1')
    assert.ok((await figure.innerText()).includes('Касательная'))
    await figure.getByRole('button', { name: 'Следующий шаг' }).click()
    assert.equal(await figure.getByRole('slider', { name: 'Шаг', exact: true }).inputValue(), '1')

    await page.goto(url + graphUrl('predator'))
    await figure.getByRole('button', { name: 'Максимум N' }).click()
    const prey = Number(await time.inputValue())
    const before = await figure.locator('output').innerText()
    await figure.getByRole('button', { name: 'Максимум C' }).click()
    const predators = Number(await time.inputValue())
    assert.ok(predators - prey > 0.28 && predators - prey < 0.3)
    assert.notEqual(await figure.locator('output').innerText(), before)
    await figure.getByRole('button', { name: 'В начало' }).click()
    assert.equal(await time.inputValue(), '0')

    await page.locator('main summary').first().click()
    await page.getByRole('button', { name: '7. Уточнение корня', exact: true }).click()
    await page.locator('figure[data-surface="algorithm"]').waitFor()
    assert.equal(page.url(), url + graphUrl('algorithm'))
  } finally {
    await browser.close()
  }
})

test('Один вектор для трёх норм', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + graphUrl('length'))
    const group = page.getByRole('group', { name: 'Значение в точке' })
    const x = group.getByRole('textbox', { name: 'x' })
    const y = group.getByRole('textbox', { name: 'y' })
    const result = group.locator('strong')
    assert.equal(await x.inputValue(), '0,6')
    assert.equal(await y.inputValue(), '0,8')
    assert.equal(await result.innerText(), 'ρ = 1')
    const canvas = page.locator('main canvas')
    const mark = () =>
      canvas.evaluate(async (el: HTMLCanvasElement) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const pixels = el.getContext('2d')!.getImageData(0, 0, el.width, el.height).data
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] === 192 && pixels[i + 1] === 46 && pixels[i + 2] === 96 && pixels[i + 3] === 255)
            return i
        }
        return -1
      })
    await canvas.scrollIntoViewIfNeeded()
    const start = await mark()
    assert.ok(start >= 0)
    await x.fill('-')
    assert.equal(await result.innerText(), 'ρ = —')
    assert.equal(await mark(), -1)
    await x.fill('-0,5')
    await y.fill('0.5')
    assert.equal(await result.innerText(), 'ρ = 0,707107')
    const moved = await mark()
    assert.ok(moved >= 0 && moved !== start)
    const position = page.locator('figure p').filter({ hasText: /^Конец вектора/ })
    assert.match(await position.innerText(), /внутри/)
    for (const [id, text] of [
      ['sum', 'ρ = 1'],
      ['max', 'ρ = 0,5'],
    ]) {
      await page
        .getByRole('radiogroup', { name: 'Модель', exact: true })
        .getByRole('radio', { checked: true })
        .press('ArrowRight')
      await page.locator('[data-surface="' + id + '"]').waitFor()
      assert.equal(await result.innerText(), text)
      assert.equal(await x.inputValue(), '-0,5')
    }
    await group.getByRole('button', { name: 'К примеру' }).click()
    assert.equal(await result.innerText(), 'ρ = 0,8')
    assert.equal(await y.inputValue(), '0,8')
    await page.getByRole('link', { name: /Нормы векторов/ }).click()
    await page.locator('[data-surface="length"]').waitFor()
    assert.equal(await result.innerText(), 'ρ = 1')
  } finally {
    await browser.close()
  }
})

test('Модели открывают связанные разделы и сохраняют выбранную вкладку при возврате', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 860 },
      reducedMotion: 'reduce',
    })
    const root = pathToFileURL('dist/index.html').href
    for (const { chapter, topics } of sections) {
      for (const topic of topics) {
        if (topic.legacy) continue
        for (const id of topic.models) {
          await page.goto(root + graphUrl(id))
          const figure = page.locator(`main figure[data-surface="${id}"]`)
          await figure.waitFor()
          assert.ok(await figure.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), id)
          for (const { href, target, label } of modelLinks(chapter, topic, id)) {
            await figure.locator(`a[href="${href}"]`).click()
            const link = page.locator(target + ' a')
            await link.waitFor()
            assert.equal(page.url(), root + href)
            const entry = modelEntry(
              id,
              Number(await link.evaluate((el) => el.parentElement!.dataset.modelSection)),
            )
            assert.equal(await link.getAttribute('href'), entry.href, href)
            assert.equal(await page.locator('main [data-surface]').count(), 0, href)
            if (target.startsWith('article')) {
              const title = await link.evaluate(
                (el) => el.closest('section')?.querySelector('h2 [data-section-title]')?.textContent,
              )
              assert.equal(title, label, href)
            }
            // В конце главы прокрутка может остановиться раньше, когда достигнут нижний край страницы.
            await page.waitForFunction((selector) => {
              const box = document.querySelector(selector)?.getBoundingClientRect()
              return box && box.top >= -2 && box.bottom <= innerHeight + 2
            }, target)
            await link.click()
            await figure.waitFor()
            assert.equal(page.url(), root + entry.href, href)
          }
        }
      }
    }
  } finally {
    await browser.close()
  }
})

test('Ссылка на модель ждёт нужный раздел', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await openFirstFrame(page, '#/l1?graph=sum')
    const link = page.locator('article [data-models~="sum"][data-model-section="8"] a')
    await page.getByRole('progressbar', { name: 'Загрузка материала' }).waitFor()
    assert.equal(await link.count(), 0)
    await page.clock.resume()
    await waitForMaterial(page)
    await link.waitFor()
    assert.equal(await link.getAttribute('href'), graphUrl('sum'))
    await page.waitForFunction(() => window.scrollY > 0)
    const box = (await link.boundingBox())!
    const height = page.viewportSize()!.height
    assert.ok(box.y > height * 0.18 && box.y < height * 0.32, String(box.y))
    await page.getByRole('link', { name: 'Теория вероятностей 3' }).click()
    await page.getByRole('heading', { name: 'Теория вероятностей', exact: true }).waitFor()
    assert.equal(await page.evaluate(() => window.scrollY), 0)
  } finally {
    await browser.close()
  }
})

test('Словарь меняет область поиска во время загрузки', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await openFirstFrame(page, '#/notation')
    const dictionary = page.getByRole('radiogroup', { name: 'Обозначения' })
    const rows = page.locator('article tbody tr')
    const total = page.locator('header').getByRole('status')
    const count = async () => Number(await total.locator('strong').innerText())
    const base = await count()
    assert.ok((await rows.count()) > 0 && (await rows.count()) < base)
    const switchTo = (name: string) =>
      dictionary.getByText(name, { exact: true }).evaluate((el) => (el as HTMLElement).click())
    await switchTo('Весь словарь')
    await dictionary.locator('input[value="all"]:checked').waitFor({ state: 'attached' })
    assert.equal(new URL(page.url()).hash, '#/notation/all')
    assert.ok((await count()) > base)
    assert.ok(await page.getByRole('progressbar', { name: 'Загрузка материала' }).isVisible())
    await switchTo('Общие')
    await dictionary.locator('input[value="base"]:checked').waitFor({ state: 'attached' })
    assert.equal(new URL(page.url()).hash, '#/notation')
    await page.clock.resume()
    await waitForMaterial(page)
    assert.equal(await count(), base)
    assert.equal(await page.locator('article tbody tr:not([data-column-offset])').count(), base)
    assert.ok(await page.locator('#notation-guide').isVisible())
  } finally {
    await browser.close()
  }
})

test('Печать во время загрузки включает всю вкладку', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await openFirstFrame(page, '#/l1')
    await page.getByRole('progressbar', { name: 'Загрузка материала' }).waitFor()
    const text = await page.evaluate(() => {
      window.dispatchEvent(new Event('beforeprint'))
      return document.querySelector('main article')!.textContent
    })
    assert.match(text, /Уточнения к лекции 1/)
    assert.doesNotMatch(text, /Практическое задание 1/)
    assert.equal(await page.locator('main [aria-busy="true"]').count(), 0)
  } finally {
    await browser.close()
  }
})

test('Вкладки глав', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const tabs = page.locator('main header nav')
    for (let n = 1; n <= 12; n++) {
      await page.goto(root + '#/l' + n + '/notation')
      await tabs.locator('input[value="notation"]:checked').waitFor({ state: 'attached' })
      assert.deepEqual(
        await tabs.locator('input').evaluateAll((inputs) => inputs.map((i) => i.getAttribute('value'))),
        [
          'theory',
          'sources',
          ...(n === 12 ? [] : ['solution']),
          ...(n >= 5 && n <= 11 ? ['lab', 'code'] : []),
          'notation',
        ],
        String(n),
      )
      assert.ok(await page.locator('main article table tbody tr').count(), String(n))
      assert.equal(await page.getByRole('dialog').count(), 0)
    }
    await page.goto(root + '#/l12/code')
    await tabs.locator('input[value="theory"]:checked').waitFor({ state: 'attached' })
    assert.equal(await tabs.locator('input[value="code"]').count(), 0)
  } finally {
    await browser.close()
  }
})

test('Код и расчёт', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const tabs = page.locator('main header nav')
    const code = page.getByRole('region', { name: 'Исходный код' })
    const slider = page.getByRole('slider', { name: 'Пара корней' })
    await page.goto(root + link(7, 'lab'))
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await slider.fill('4')
      await tabs.locator('label:has(input[value="code"])').click()
      await code.waitFor()
      assert.equal(page.url(), root + link(7, 'code'))
      assert.equal(await page.getByRole('dialog').count(), 0)
      assert.ok(await slider.isHidden())
      await code.getByText('Файл целиком', { exact: true }).first().click()
      await code.getByText('root()', { exact: true }).click()
      await code.locator('[data-section-title]').filter({ hasText: 'roots.ts · root()' }).waitFor()
      assert.equal(page.url(), root + link(7, 'code') + '/module/root')
      const source = readFileSync('src/math/roots.ts', 'utf8')
      assert.equal(
        await code.locator('[data-line]').first().getAttribute('data-line'),
        String(source.split('export function root')[0].split('\n').length),
      )
      assert.doesNotMatch(await code.locator('pre').innerText(), /import \{/)
      assert.equal(
        decodeURIComponent((await code.locator('a[download]').getAttribute('href'))!.split(',')[1]),
        source,
      )
      await page.keyboard.press('Escape')
      assert.ok(await code.isVisible())
      await code.getByText('Общие', { exact: true }).click()
      await code.locator('a[download="common.ts"]').waitFor()
      assert.equal(page.url(), root + link(7, 'code') + '/common')
      assert.equal(await code.locator('a[download]').getAttribute('download'), 'common.ts')
      assert.match(await code.locator('pre').innerText(), /function bisect/)
      await code.getByText('Пример', { exact: true }).click()
      await code.locator('a[download="example.json"]').waitFor()
      assert.equal(page.url(), root + link(7, 'code') + '/example')
      assert.equal(await code.locator('a[download]').getAttribute('download'), 'example.json')
      // История с оценками и отрезками содержит несколько порций строк кода.
      await waitForMaterial(page)
      const example = JSON.parse(await code.locator('pre').innerText())
      assert.equal(example.eps, 0.0001)
      assert.equal(example.intervals.length, example.results[0].history.length)
      await tabs.locator('label:has(input[value="notation"])').click()
      const search = page.getByRole('searchbox', { name: 'Поиск по словарю' })
      await search.fill('H_l')
      assert.equal(page.url(), root + link(7, 'notation'))
      await page
        .locator('main article tbody')
        .getByText(/Левая ветвь/)
        .waitFor()
      assert.equal(await page.getByRole('dialog').count(), 0)
      await tabs.locator('label:has(input[value="lab"])').click()
      assert.equal(await slider.inputValue(), '4')
      await page.getByRole('button', { name: 'Сбросить параметры' }).click()
      assert.equal(await slider.inputValue(), '1')
    }
  } finally {
    await browser.close()
  }
})

test('Короткие числовые массивы в JSON занимают одну строку', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const code = page.getByRole('region', { name: 'Исходный код' })
    async function example(chapter: number) {
      await page.goto(pathToFileURL('dist/index.html').href + '#/l' + chapter + '/code')
      await code.getByText('Пример', { exact: true }).click()
      await waitForMaterial(page)
      const text = (await code.locator('pre').textContent())!.trimEnd()
      const href = await code.locator('a[download]').getAttribute('href')
      assert.equal(decodeURIComponent(href!.split(',')[1]), text)
      return text
    }

    const linear = await example(5)
    assert.ok(linear.includes('    [31, 28, 19, 2],\n    [19, 31, 21, 21],\n    [75, 38, 48, 56]'))
    assert.match(linear, /"solution": \[[^\n]+\]/)
    assert.deepEqual(
      JSON.parse(linear).solution,
      [-1.2359692534484572, -1.4310835000526485, 4.230809729388228],
    )

    const populations = await example(11)
    assert.match(populations, /"firstTen": \[\n/)
    assert.equal(JSON.parse(populations).firstTen.length, 10)
  } finally {
    await browser.close()
  }
})

test('Поиск на карте и в словаре обновляет один счётчик и возвращает фокус после очистки', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const main = page.getByRole('main')
    const search = main.getByRole('searchbox')
    const status = main.getByRole('status')
    const glow = () =>
      search.evaluate((el) => Number(getComputedStyle(el.parentElement!, '::after').opacity))
    for (const route of ['#/map', '#/notation', '#/l5/notation']) {
      await page.goto(pathToFileURL('dist/index.html').href + route)
      await search.waitFor()
      await page.evaluate(() => document.fonts.ready)
      const total = await status.innerText()
      assert.match(total, /Всего \d+/, route)
      for (const width of [320, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        const where = `${route} при ${width} px`
        await search.blur()
        const idle = await glow()
        const field = await search.boundingBox()
        await search.fill('при')
        assert.ok((await glow()) > idle, where)
        assert.match(await status.innerText(), /Найдено [1-9]\d*/, where)
        const matches = await status.getByText('Найдено', { exact: true }).boundingBox()
        assert.ok(field && matches && field.x + field.width <= matches.x, where)
        assert.ok(matches.x + matches.width <= width, where)
        assert.equal((await search.boundingBox())?.width, field.width, where)
        await main.getByRole('button', { name: 'Очистить поиск' }).click()
        assert.equal(await search.inputValue(), '', where)
        assert.ok(await search.evaluate((el) => el === document.activeElement), where)
        assert.equal(await status.innerText(), total, where)
      }
    }
  } finally {
    await browser.close()
  }
})

test('Вопросы преподавателю сохраняют поиск по центру и пояснение под панелью', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/discussion')
    const header = page.locator('main article > header')
    const search = header.getByRole('searchbox', { name: 'Поиск по вопросам' })
    await search.waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await header.getByRole('status').count(), 1)
    assert.equal(await header.getByRole('radiogroup').count(), 0)
    assert.doesNotMatch(await header.innerText(), /Вопросы преподавателю|Копировать список|\d+ из \d+/)
    const total = await page.locator('[data-question]').count()
    assert.ok(total > 1)
    const print = header.getByRole('button', { name: 'Печать', exact: true })
    const lead = header.locator('p').first()
    for (const width of [1440, 1280, 768, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const panel = await header.boundingBox()
      const field = await search.boundingBox()
      assert.equal(field?.height, 50)
      assert.ok(width >= 768 ? field.width === 400 : field.width > 0 && field.width < width)
      assert.ok(panel && Math.abs(field.x + field.width / 2 - (panel.x + panel.width / 2)) < 1)
      const filters = await header
        .locator('summary')
        .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().bottom))
      const button = await print.boundingBox()
      const text = await lead.boundingBox()
      assert.ok(button && text && text.y > Math.max(...filters, button.y + button.height))
      assert.equal(await print.evaluate((el) => getComputedStyle(el).padding), '11px 12px')
      if (width === 1440) {
        assert.equal(button.y + button.height / 2, field.y + field.height / 2)
        assert.deepEqual(filters, Array(2).fill(button.y + button.height))
      }
      await search.fill('l5-16')
      await header.getByText('Найдено 1', { exact: true }).waitFor()
      assert.equal(await page.locator('[data-question]').count(), 1)
      assert.deepEqual(await search.boundingBox(), field)
      assert.ok(await header.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await header.getByRole('button', { name: 'Сбросить' }).click()
      await header.getByText('Всего ' + total, { exact: true }).waitFor()
    }
  } finally {
    await browser.close()
  }
})

test('Вопрос показывает оригинал и выделяет правку в веб-версии', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/discussion')
    const entry = (id: string) => page.locator('[data-question="' + id + '"]')
    const first = entry('l1-04')
    const example = entry('l3-08')
    await first.waitFor()
    for (const [question, file, number] of [
      [first, 'word/l1-3.png', 3],
      [example, 'word/l3-4.png', 4],
      [entry('l5-16'), 'lecture-05-linear-algebra/13.webp', 13],
    ] as const) {
      const image = question.locator('img')
      assert.equal(await image.count(), 1)
      assert.equal(await image.getAttribute('src'), './materials/' + file)
      assert.ok((await question.innerText()).includes('Оригинал · с. ' + number))
      assert.doesNotMatch(await question.innerText(), /PDF, с\.|Снимок Word|Сверить с оригиналом/)
    }

    const book = entry('book-77')
    assert.equal(await book.locator('button img, a img').count(), 0)
    assert.doesNotMatch(await book.innerText(), /Вся страница/)
    await book.getByText('Оригинал · с. 59').click()
    await book.locator('span:has(> img[src$="/word/book-59.png"])').click()
    assert.equal(await page.getByRole('dialog').count(), 0)

    assert.deepEqual(await first.locator('dt').allInnerTexts(), ['Было', 'В веб-версии'])
    assert.deepEqual(await first.locator('dd').allInnerTexts(), ['A ∩ B = B ⊃ A', 'A ∩ B = B ∩ A'])
    assert.deepEqual(await first.locator('mark').allInnerTexts(), ['⊃', '∩'])
    const colors = await first.locator('mark').evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).backgroundColor),
    )
    assert.deepEqual(colors, ['rgb(255, 237, 179)', 'rgb(215, 245, 230)'])
    assert.deepEqual(await page.locator('main article > header p span').allInnerTexts(), [
      'Исходная запись преподавателя',
      'Уже внесённое исправление в веб-версии',
    ])
    assert.equal(await example.locator('dd').first().locator('mark').first().innerText(), 'P(A/B)')
    assert.equal(await example.locator('dd').last().locator('mark').first().innerText(), 'P(B | A)')
    assert.deepEqual(await entry('l10-28').locator('mark').allInnerTexts(), ['λ₁', 'λᵢ'])
    assert.equal(await page.locator('[data-question] dd:not(:has(mark))').count(), 0)
    assert.doesNotMatch(await page.locator('main article').innerText(), /Вариант для обсуждения/)
    const scan = first.locator('img + span')
    assert.equal(await first.locator('img ~ span').count(), 1)
    assert.equal(await scan.evaluate((el) => getComputedStyle(el).borderLeftWidth), '0px')
    const headings = await page.locator('[data-question] h3').allInnerTexts()
    assert.ok(headings.every((title, i) => title.startsWith(i + 1 + '. ')))
    const search = page.getByRole('searchbox', { name: 'Поиск по вопросам' })
    await search.fill('№ 8')
    await first.waitFor({ state: 'hidden' })
    assert.equal(await example.locator('h3').innerText(), headings[7])
    await page.setViewportSize({ width: 390, height: 900 })
    await example.getByRole('button', { name: 'Открыть веб-версию' }).click()
    const fragment = page.getByRole('dialog').locator('[data-reading] > div')
    await fragment.locator('.katex-display').waitFor()
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await fragment.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await page.keyboard.press('Escape')
    await fragment.waitFor({ state: 'hidden' })
    await page.setViewportSize({ width: 1280, height: 720 })
    await search.fill('')
    await first.waitFor()

    await first.getByRole('link', { name: 'Коммутативность пересечения, пункт 2' }).click()
    await page.getByRole('link', { name: 'Все вопросы' }).waitFor()
    assert.equal(new URL(page.url()).hash, '#/discussion/l1-04')
    assert.equal(await page.locator('[data-question]').count(), 1)
    const dialog = page.getByRole('dialog')
    await first.getByRole('button', { name: /Открыть страницу целиком/ }).click()
    await dialog.locator('img[src$="/word/l1-3.png"]').waitFor()
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await first.getByRole('button', { name: 'Открыть веб-версию' }).click()
    await dialog.locator('.katex').first().waitFor()
    assert.match((await dialog.locator('annotation').first().textContent()) ?? '', /A\\cap B=B\\cap A/)
    assert.doesNotMatch(await dialog.innerText(), /PDF/)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })

    await page.emulateMedia({ media: 'print' })
    const printed = await first.innerText()
    assert.ok(printed.includes(headings[0]))
    assert.match(printed, /Лекция 1 · Оригинал · с\. 3/)
    assert.match(printed, /A ∩ B = B ⊃ A/)
    assert.match(printed, /A ∩ B = B ∩ A/)
    assert.doesNotMatch(printed, /Вся страница|Открыть веб-версию|Копировать/)
  } finally {
    await browser.close()
  }
})

test('Вкладки, поиск и печать словаря помещаются в панели', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/notation')
    const header = page.locator('main > header')
    await header.getByRole('searchbox').waitFor()
    await page.evaluate(() => document.fonts.ready)
    for (const width of [320, 390, 768, 1024, 1366, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      const layout = await header.evaluate((h) => {
        const box = h.getBoundingClientRect()
        const tabs = h.querySelector('[role="radiogroup"]')!.getBoundingClientRect()
        const print = h.querySelector('button[aria-label="Печать словаря"]')!.getBoundingClientRect()
        const filter = h.querySelector('summary')!.getBoundingClientRect()
        const input = h.querySelector('input[type="search"]')!.getBoundingClientRect()
        const count = h.querySelector('[role="status"]')!.getBoundingClientRect()
        return {
          fits: h.scrollWidth <= h.clientWidth + 1 && tabs.right <= print.left,
          aligned: tabs.left === box.left && tabs.top === print.top,
          ordered: filter.right <= input.left && input.width > 0 && input.right <= count.left,
          inline:
            filter.left - tabs.right === 8 && print.left - count.right === 8 && input.top < tabs.bottom,
          below: print.right === box.right && input.top >= tabs.bottom && input.top >= print.bottom,
        }
      })
      assert.ok(layout.fits, String(width))
      assert.ok(layout.aligned, String(width))
      assert.ok(layout.ordered, String(width))
      assert.ok(width >= 768 ? layout.inline : layout.below, String(width))
    }
  } finally {
    await browser.close()
  }
})

test('Общие обозначения', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/notation')
    const search = page.getByRole('searchbox', { name: 'Поиск по словарю' })
    await search.fill('↔')
    const row = page.locator('main tbody tr')
    assert.equal(await row.count(), 1)
    assert.equal(await row.locator('code[data-lang="cs"]').innerText(), 'a == b')
    assert.equal(await row.locator('code[data-lang="sql"]').innerText(), 'a = b')
    await search.fill('лекция 10 Ψᵣ')
    await page.getByText(/Ничего не найдено/).waitFor()
    await page.getByText('Весь словарь', { exact: true }).click()
    await row.filter({ hasText: /штраф/ }).first().waitFor()
    assert.equal(await search.inputValue(), 'лекция 10 Ψᵣ')
    await page.locator('header').getByText('Общие', { exact: true }).click()
    await page.getByText(/Ничего не найдено/).waitFor()
    assert.equal(await row.count(), 0)
  } finally {
    await browser.close()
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

test('Для сравнения с SQL доступны запросы LINQ или алгоритмы на C#', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const block = page
      .locator('main figure')
      .filter({ has: page.getByRole('radiogroup') })
      .first()
    for (const [route, language, snippet] of [
      ['#/l1', 'LINQ', 'A.Union(B)'],
      ['#/l5', 'C#', 'Jacobi('],
      ['#/notation', 'LINQ', 'A.All('],
    ]) {
      await page.goto(root + route)
      const code = block.locator('pre')
      await code.filter({ hasText: snippet }).waitFor()
      assert.deepEqual(await block.locator('label').allTextContents(), [language, 'SQL'], route)
      assert.ok(await block.getByRole('radio', { name: language }).isChecked())
      const original = await code.innerText()
      await block.getByText('SQL', { exact: true }).click()
      assert.match(await code.innerText(), /SELECT/)
      await block.getByText(language, { exact: true }).click()
      assert.equal(await code.innerText(), original)
    }
  } finally {
    await browser.close()
  }
})

test('В главе 3 перед каждой формулой вероятности есть словесное определение', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l3')
    const section = page.locator('article section').filter({ hasText: 'Три определения вероятности' })
    for (const [title, meaning] of [
      ['Классическая вероятность', /равновозможн.*отношение числа/],
      ['Статистическая вероятность', /стабилизируется относительная частота/],
      ['Геометрическая вероятность', /равномерн.*отношение мер/],
    ] as const) {
      const heading = section.getByRole('heading', { name: title, exact: true })
      const text = await heading.evaluate((h) => {
        const formula = h.parentElement!.querySelector('.katex-display')!
        const range = document.createRange()
        range.setStartAfter(h)
        range.setEndBefore(formula)
        const fragment = range.cloneContents()
        fragment.querySelectorAll('.katex').forEach((el) => el.remove())
        return fragment.textContent.replace(/\s+/g, ' ')
      })
      assert.match(text, meaning, title)
      const lists = heading.locator('..').locator('dl[aria-label="Обозначения"]')
      const names = await lists.locator('dt annotation').allTextContents()
      if (title === 'Классическая вероятность') {
        assert.deepEqual(names, ['A', 'n', 'm', 'P(A)'])
        const { plain } = await copySelection(heading.locator('..'))
        assert.match(plain, /P\(A\) = m\/n\.\nA — событие/)
        assert.match(plain, /\nn — число всех равновозможных исходов/)
        assert.match(plain, /\nm — число исходов/)
        assert.match(plain, /\nP\(A\) — .*без единиц измерения/)
      } else if (title === 'Статистическая вероятность') {
        assert.deepEqual(names, ['n^*', 'm^*', 'P^*(A)', 'n^*\\to\\infty', 'P(A)'])
        assert.match(await lists.first().innerText(), /журнале опыта/)
      } else {
        assert.deepEqual(names, ['G', 'A', '\\operatorname{mes}', 'P(A)'])
        assert.match(await lists.first().innerText(), /см².*см³/)
      }
    }
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => document.fonts.ready)
      const fits = await section
        .locator('dl')
        .evaluateAll((lists) => lists.every((list) => list.scrollWidth <= list.clientWidth + 1))
      assert.ok(fits, String(width))
    }
  } finally {
    await browser.close()
  }
})

test('В главах и решениях знаки не заменяют слова, а формулы отделены от текста', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const reading = page.locator('article[data-reading]')
    for (let n = 1; n <= 12; n++) {
      for (const part of n === 12 ? [''] : ['', '/solution']) {
        const route = `#/l${n}${part}`
        const previous = await page.$('article[data-reading]')
        await page.goto(root + route)
        if (previous) await previous.waitForElementState('hidden')
        await reading.waitFor()
        await waitForMaterial(page)
        const validSymbols = await reading.evaluate((article) => {
          const lists = article.querySelectorAll('dl[aria-label="Обозначения"]')
          return (
            lists.length > 0 &&
            Array.from(lists).every((list) => {
              const names = new Set<string>()
              return (
                list.childElementCount > 0 &&
                Array.from(list.children).every((row) => {
                  const name = row.querySelector('dt annotation')?.textContent.trim()
                  if (
                    !name ||
                    names.has(name) ||
                    !row.querySelector('dd')?.textContent.replace('—', '').trim()
                  )
                    return false
                  names.add(name)
                  return true
                })
              )
            })
          )
        })
        assert.ok(validSymbols, route)
        const errors = await reading.evaluate((article) => {
          const copy = article.cloneNode(true) as HTMLElement
          copy.querySelectorAll('pre, code, svg, .katex-display').forEach((el) => el.replaceWith(' '))
          // Метка сохраняет границы строчной формулы, не затрагивая её математическую запись.
          copy.querySelectorAll('.katex').forEach((el) => el.replaceWith('◇'))
          copy.querySelectorAll('div, p, li, h2, h3, h4, th, td').forEach((el) => {
            el.before(' ')
            el.after(' ')
          })
          const text = copy.textContent.replace(/\s+/g, ' ')
          return (
            text.match(/.{0,30}(?:\bvs\b|[а-яё]{2,} [+=] [а-яё]{2,}|[а-яё]◇|◇[а-яё]).{0,30}/gi) ?? []
          )
        })
        assert.deepEqual(errors, [], route)
        assert.equal(await reading.locator('.katex-error').count(), 0, route)
      }
    }
  } finally {
    await browser.close()
  }
})

test('Сравнение вариантов сохраняет подписи и формулы при смене ширины', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l2/solution')
    const table = page.locator('main table').filter({ hasText: 'Вариант 1' })
    await table.waitFor()
    await page.evaluate(() => document.fonts.ready)
    const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Решение' }) })
    const labels = ['Вариант 1', 'Вариант 2']
    assert.deepEqual((await table.getByRole('columnheader').allTextContents()).slice(1), labels)
    assert.equal(await row.locator('td .katex').count(), 2)
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const cells = await row.locator('td').evaluateAll((items) =>
        items.map((cell) => ({
          label: getComputedStyle(cell, '::before').content,
          fits: cell.scrollWidth <= cell.clientWidth + 1,
        })),
      )
      for (const [i, label] of labels.entries()) {
        assert.ok(cells[i].fits, label)
        if (width === 320) assert.ok(cells[i].label.includes(label))
        else assert.equal(cells[i].label, 'none')
      }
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
        await waitForMaterial(page)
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

test('Общий словарь и нотация главы', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const tabs = page.getByRole('radiogroup', { name: 'Материалы главы' })
    await page.goto(root + '#/notation/functional-analysis')
    await page.waitForURL(root + '#/functional-analysis/notation')
    await tabs.locator('input[value="notation"]:checked').waitFor({ state: 'attached' })
    await page.getByRole('link', { name: 'Общие обозначения', exact: true }).click()
    await page.waitForURL(root + '#/notation')
    await page.getByRole('radiogroup', { name: 'Обозначения', exact: true }).waitFor()
    await page.goto(root + '#/materials/functional-analysis')
    await page.waitForURL(root + '#/functional-analysis/materials')
    await tabs.locator('input[value="sources"]:checked').waitFor({ state: 'attached' })
    await tabs.locator('label:has(input[value="theory"])').click()
    await page.waitForURL(root + '#/functional-analysis/theory')
    await tabs.locator('label:has(input[value="notation"])').click()
    await page.waitForURL(root + '#/functional-analysis/notation')
  } finally {
    await browser.close()
  }
})

test('Отметки, прокрутка и история', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const base = '#/statistics/theory'
    const marks = page.getByRole('navigation', { name: 'Содержание' }).locator(':scope > button')
    const heading = (key: string) => page.locator('main [data-section-key="' + key + '"]')
    const length = () => page.evaluate(() => history.length)
    async function check(key: string) {
      const href = base + '/section/' + key
      await page.waitForURL(root + href)
      const title = heading(key)
      await title.waitFor()
      await page.waitForFunction((key) => {
        const el = document.querySelector('[data-section-key="' + key + '"]')
        return el && Math.abs(el.getBoundingClientRect().top - 28) < 2
      }, key)
      const active = marks.and(page.locator('[aria-current="location"]'))
      await active.waitFor()
      assert.equal(await active.getAttribute('data-section-url'), href)
      assert.ok((await title.innerText()).includes((await active.getAttribute('aria-label'))!))
    }

    await page.goto(root + '#/l4')
    await page.waitForURL(root + base)
    await marks.nth(6).waitFor()
    await waitForMaterial(page)
    const initial = await length()
    const urls = await marks.evaluateAll((els) => els.map((el) => el.getAttribute('data-section-url')))
    assert.equal(new Set(urls).size, 7)
    assert.ok(urls.every((url) => url?.startsWith(base + '/section/')))
    await marks.nth(4).hover()
    assert.equal(page.url(), root + base)
    await marks.nth(4).click()
    await check('hypotheses')
    assert.equal(await length(), initial + 1)
    await marks.nth(4).click()
    assert.equal(await length(), initial + 1)
    await page.reload()
    await check('hypotheses')
    await waitForMaterial(page)
    await heading('sampling').evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - 28))
    await check('sampling')
    assert.equal(await length(), initial + 1)
    await marks.nth(1).click()
    await check('population-and-sample')
    await page.goBack()
    await check('sampling')
    await page.goForward()
    await check('population-and-sample')
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForURL(root + base)
    assert.equal(await length(), initial + 2)
    await page.goto(root + base + '/section/missing')
    await page.waitForURL(root + base)
    assert.equal(await page.evaluate(() => scrollY), 0)
  } finally {
    await browser.close()
  }
})

test('Прямые ссылки на пункты содержания', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const rail = page.getByRole('navigation', { name: 'Содержание' })
    for (const [hash, selector] of [
      ['#/processes/theory/section/correlation', '#correlation h3'],
      ['#/functional-analysis/materials/assignment/section/2', 'article h2:nth-of-type(2)'],
      ['#/processes/materials/questions/section/books', 'article h3'],
      ['#/notation/all/section/linear-algebra', '[data-section-key="linear-algebra"]'],
      ['#/statistics/solution/task/2', '[data-task="2"]'],
      ['#/constrained-optimization/solution/sheets/2', '[data-sheet="2"]'],
      ['#/linear-systems/lab/section/2', '[data-lab] section h2'],
      ['#/linear-systems/lab/spectrum/section/2', '[data-lab] section h2'],
      ['#/nonlinear-equations/code/module/root/section/source', '[data-section-key="source"]'],
      ['#/discussion/section/lecture-3', '[data-section-key="lecture-3"]'],
    ]) {
      await page.goto(root + hash)
      await rail.locator('[data-section-url="' + hash + '"][aria-current="location"]').waitFor()
      await waitForMaterial(page)
      assert.equal(page.url(), root + hash)
      const target = page.locator('main ' + selector).first()
      await target.waitFor()
      assert.ok(
        await target.evaluate((el) => {
          const bounds = el.getBoundingClientRect()
          return bounds.top >= 0 && bounds.top < innerHeight
        }),
        hash,
      )
      if (hash.includes('/code/')) assert.match(await target.innerText(), /roots\.ts · root\(\)/)
      if (hash.includes('/spectrum/')) assert.match(await target.innerText(), /Собственные значения/)
    }
  } finally {
    await browser.close()
  }
})

test('Содержание вне меню глав', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1366, height: 590 },
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l1/sources')
    const toc = page.getByRole('navigation', { name: 'Содержание' })
    const marks = toc.locator(':scope > button')
    const section = toc.getByRole('button', { name: 'Метрические пространства', exact: true })
    await section.waitFor()
    await waitForMaterial(page)
    assert.equal(await marks.count(), 13)
    assert.equal(await page.locator('aside [aria-current="location"]').count(), 0)
    assert.doesNotMatch(await page.locator('aside').innerText(), /содержание/i)
    const menu = (await page.locator('aside').boundingBox())!
    const rail = (await toc.boundingBox())!
    const heading = page.getByRole('heading', { name: 'Метрические пространства', exact: true })
    assert.ok(rail.x >= menu.x + menu.width && rail.x + rail.width <= (await heading.boundingBox())!.x)
    assert.ok(rail.y > 0 && rail.y + rail.height < 590)
    const card = toc.getByRole('button', { name: /Перейти к разделу/ })
    assert.ok(await card.isHidden())
    await section.hover()
    assert.match(await card.innerText(), /Метрические пространства\s+Метрическим пространством/)
    assert.ok((await card.boundingBox())!.x >= rail.x + rail.width - 1)
    const lengths = await marks
      .locator('span')
      .evaluateAll((spans) => spans.map((span) => span.getBoundingClientRect().width))
    assert.ok(lengths[3] > lengths[4] && lengths[4] > lengths[5] && lengths[5] > lengths[6])
    await page.keyboard.press('Escape')
    assert.ok(await card.isHidden())
    await section.click()
    await toc.locator('[aria-current="location"][aria-label="Метрические пространства"]').waitFor()
    assert.equal(new URL(page.url()).hash, '#/functional-analysis/materials/section/4')
    assert.ok(Math.abs((await heading.boundingBox())!.y - 28) < 2)
    assert.deepEqual(await toc.boundingBox(), rail)
    await page.evaluate(() => window.scrollTo(0, 0))
    await toc.locator('[aria-current="location"][aria-label="Элементы теории множеств"]').waitFor()
    await marks.first().focus()
    await page.keyboard.press('ArrowDown')
    assert.match(await card.innerText(), /Операции над множествами/)
    await page.keyboard.press('Enter')
    await toc.locator('[aria-current="location"][aria-label="Операции над множествами"]').waitFor()
    assert.equal(new URL(page.url()).hash, '#/functional-analysis/materials/section/2')
    await page.locator('header input[value="1"]').evaluate((el) => (el as HTMLInputElement).click())
    await toc.getByRole('button', { name: '1. Неравенство для нормы' }).waitFor()
    await waitForMaterial(page)
    assert.deepEqual(
      await marks.evaluateAll((items) => items.map((el) => el.getAttribute('aria-label'))),
      ['1. Неравенство для нормы', '2. Выбор нормы функции', '3. Расстояние до множества'],
    )
    await page.emulateMedia({ media: 'print' })
    assert.ok(await toc.isHidden())
  } finally {
    await browser.close()
  }
})

test('Закладки одноимённых разделов', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l10/solution')
    const toc = page.getByRole('navigation', { name: 'Содержание' })
    const entries = toc.getByRole('button', { name: 'Прямые методы', exact: true })
    const bookmark = toc.getByRole('button', { name: 'Закладка' })
    await entries.first().waitFor()
    await waitForMaterial(page)
    await entries.first().hover()
    assert.equal(await entries.count(), 2)
    await bookmark.click()
    assert.equal(await bookmark.getAttribute('aria-pressed'), 'true')
    await page.reload()
    await entries.first().waitFor()
    await waitForMaterial(page)
    await entries.last().hover()
    assert.equal(await bookmark.getAttribute('aria-pressed'), 'false')
    await entries.first().hover()
    assert.equal(await bookmark.getAttribute('aria-pressed'), 'true')
    await bookmark.click()
    assert.equal(await bookmark.getAttribute('aria-pressed'), 'false')
  } finally {
    await browser.close()
  }
})

test('Содержание на сенсорном экране', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({
      hasTouch: true,
      reducedMotion: 'reduce',
      viewport: { width: 390, height: 844 },
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l1/sources')
    const toc = page.getByRole('navigation', { name: 'Содержание' })
    await page.locator('header input[value="2"]').evaluate((el) => (el as HTMLInputElement).click())
    const section = toc.getByRole('button', { name: '20–23. Обратные операторы', exact: true })
    await section.waitFor()
    await waitForMaterial(page)
    assert.equal((await toc.boundingBox())!.x, 0)
    await page.getByRole('button', { name: 'Меню', exact: true }).tap()
    const drawer = page.getByRole('dialog', { name: 'Навигация по курсу' })
    assert.equal(await drawer.locator('nav a[href$="/theory"]:has(small)').count(), 12)
    assert.equal(await drawer.locator('[aria-label="Содержание"]').count(), 0)
    await drawer.getByRole('button', { name: 'Закрыть меню' }).tap()
    await section.tap()
    assert.equal(new URL(page.url()).hash, '#/functional-analysis/materials/problems')
    const card = toc.getByRole('button', { name: /Перейти к разделу/ })
    assert.match(await card.innerText(), /20–23. Обратные операторы/)
    const box = (await card.boundingBox())!
    assert.ok(box.x > 0 && box.x + box.width <= 390 && box.y > 0 && box.y + box.height <= 844)
    await card.tap()
    const address = new URL(page.url()).hash
    assert.match(address, /^#\/functional-analysis\/materials\/problems\/section\/\d+$/)
    assert.ok(await card.isHidden())
    assert.equal(await page.locator('dialog[open]').count(), 0)
    const target = page.getByRole('heading', { name: '20–23. Обратные операторы' })
    assert.ok(Math.abs((await target.boundingBox())!.y - 28) < 2)
    await page.reload()
    await toc.locator('[aria-current="location"][data-section-url="' + address + '"]').waitFor()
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
