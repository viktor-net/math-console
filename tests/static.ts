import { sheetPages, pageImage } from '../src/sheets.ts'
import { topics } from '../src/course/exam.ts'
import { chapterFiles, originalPage } from '../src/course/originals.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { openBrowser } from '../scripts/print.ts'
import katex from 'katex'
import type { Locator } from 'playwright-core'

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
        ['Самостоятельный разбор', 'independent'],
        ['Нет разбора', 'missing'],
        ['Специальная часть', 'special'],
      ]) {
        const button = legend.getByRole('button', { name: label })
        await button.click()
        await dialog.waitFor()
        assert.ok(await dialog.getByRole('heading', { name: label, exact: true }).isVisible())
        assert.equal(await dialog.locator('li').count(), topics.filter((t) => t.coverage === state).length)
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
      await dialog.locator('a[href="#/exam/' + id + '"]').click()
      await page.locator('#' + id).waitFor()
      assert.equal(await page.locator('.katex-error').count(), 0)
      await page.goto(root + '#/map')
      await legend.waitFor()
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
            return { fit, left, right, inline }
          })
        })
        for (const [i, { fit, left, right, inline }] of layout.entries()) {
          const button = where + ' ' + expected[i]
          assert.ok(fit, button)
          assert.ok(left >= 8 && left <= 12, button + ' слева ' + left)
          assert.ok(Math.abs(left - right) < 1, button + ' справа ' + right)
          if (width >= 500 || mode === 'theory') {
            assert.ok(inline, button + ' — значок PDF должен быть слева от подписи')
          }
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
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1920, height: 900 } })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l5')
    const nav = page.locator('main > header nav')
    const theory = nav.locator('input[value="theory"]')
    const materials = nav.locator('input[value="sources"]')
    const group = nav.getByRole('radiogroup')
    const color = (input: Locator) => input.evaluate((el) => getComputedStyle(el.nextElementSibling!).color)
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

test('Заголовки и содержание пояснений', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1920, height: 900 } })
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
      assert.ok(await dialog.locator('[data-dialog-scroll]').evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'hidden' })
      assert.equal(page.url(), url)
      assert.ok(await help.evaluate((el) => el === document.activeElement))
      return body
    }
    await page.goto(root + '#/l5')
    await check('Теория', 'малая невязка', 'Печать теории')
    await check('Материалы', 'Лекция', 'Задание', 'Mathcad', 'Посмотреть оригинал')
    await check('Решение', 'следу матрицы', 'варианта 2', 'Листы')
    await check('Код', 'linear.ts', 'eliminate()', 'common.ts')
    await check('Нотация', 'Ax=b', 'столбец неизвестных')
    assert.ok(await header.getByRole('radio', { name: 'Теория' }).isChecked())
    await page.goto(root + '#/l1/sources')
    await check('Материалы', 'Задачник', 'Задание общее')
    await check('Лекция', 'Метрические пространства', '14 стр.')
    await check('Задание', 'аксиомам нормы', '1 стр.')
    await check('Задачник', '51 задача', '36 стр.')
    assert.ok(await header.getByRole('radio', { name: 'Лекция' }).isChecked())
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto(root + '#/l12')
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
    const root = pathToFileURL('dist/index.html').href + '#/l5'
    await page.goto(root)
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
      assert.equal(page.url(), root)
      assert.ok(await header.getByRole('radio', { name: 'Теория' }).isChecked())
    }
    await page.evaluate(() => {
      window.print = () => {
        document.body.dataset.printed = location.hash
      }
    })
    for (const [part, label] of [
      ['', 'теории'],
      ['/solution', 'решения'],
      ['/lab', 'расчёта'],
    ]) {
      await page.goto(root + part)
      const print = header.getByRole('button', { name: 'Печать ' + label, exact: true })
      await print.getByText('PDF', { exact: true }).waitFor()
      await print.click()
      assert.equal(await page.locator('body').getAttribute('data-printed'), '#/l5' + part)
    }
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
      for (const width of [1366, 320, 1024]) {
        await page.setViewportSize({ width, height: 900 })
        const visible = await math.evaluate(async (el) => {
          // Изменение ширины вызывает ResizeObserver, затем обновляется кегль.
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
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
        })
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

test('Выделение части формулы и копирование целиком по значку', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: async (s: string) => (document.body.dataset.copied = s) },
      })
    })
    await page.goto(pathToFileURL('dist/index.html').href + '#/l10')
    const formula = page.locator('main .katex-display .katex-html').first()
    await formula.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await formula.locator('.mop').click()
    assert.ok(await page.evaluate(() => getSelection()!.isCollapsed))
    assert.equal(await page.locator('body').getAttribute('data-copied'), null)

    // Проверяем настоящее выделение мышью в обе стороны, включая верхний индекс.
    const letter = (s: string) =>
      formula.locator('.mathnormal').filter({ hasText: new RegExp('^' + s + '$') }).first()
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
    await page.locator('main dt [data-formula-copy]').first().click()
    assert.equal(await page.locator('body').getAttribute('data-copied'), 'xⱼ')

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
        .locator(`aside nav a[aria-current="page"][href="#/l${n}"]`)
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
        for (const width of [320, 390, 768, 1366, 1536, 1920]) {
          await page.setViewportSize({ width, height: 900 })
          // После изменения ширины React переносит оглавление в мобильное меню и обратно.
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
            const labels = [...nav.querySelectorAll('label')]
            const active = nav.querySelector('input:checked')!.closest('label')!.getBoundingClientRect()
            const plate = nav.querySelector('[role="radiogroup"] > span')!.getBoundingClientRect()
            return {
              tabCount: labels.length,
              rows: new Set(labels.map((label) => label.getBoundingClientRect().top)).size,
              navFits: nav.scrollWidth <= nav.clientWidth + 1,
              aligned: Math.abs(plate.top - active.top) < 1 && Math.abs(plate.height - active.height) < 1,
              height: box.height,
              titleTop: h.querySelector('h1')!.getBoundingClientRect().top - box.top,
              pads: tabs.flatMap((s) => {
                const css = getComputedStyle(s)
                return [parseFloat(css.paddingLeft), parseFloat(css.paddingRight)]
              }),
              items: [...controls].map((el) => {
                const r = el.getBoundingClientRect()
                const nav = el.closest('nav')
                const x = r.x + (nav?.scrollLeft ?? 0)
                const name = el.getAttribute('aria-label') ?? el.innerText
                const key = nav ? name + ':' + [...nav.querySelectorAll<HTMLElement>('label')].indexOf(el) : name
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
          if (width >= 1536) assert.equal(layout.height, sample.height, where)
          if (width === 1366) assert.equal(layout.height, 2 * sample.height + 6, where)
          if (width >= 1536 && page.url().endsWith('#/l1/sources')) {
            assert.equal(layout.pads.length, 14, 'У всех семи вкладок видны оба боковых отступа')
          }
          assert.ok(layout.titleTop >= 0, where)
          assert.ok(layout.pads.length && Math.min(...layout.pads) >= 8, where)
          assert.equal(new Set(layout.pads).size, 1, where)
          for (const { name, rect, fits } of layout.items) {
            assert.ok(fits, where + ' ' + name)
            // На телефоне вкладки делят ширину поровну, действия зависят лишь от числа рядов.
            const group: number = width <= 390 && name.includes(':') ? layout.tabCount : layout.rows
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

test('Вкладки глав', async () => {
  const browser = await openBrowser()
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    const root = pathToFileURL('dist/index.html').href
    const tabs = page.locator('main header nav')
    for (let n = 1; n <= 12; n++) {
      await page.goto(root + '#/l' + n + '/notation')
      await tabs.locator('input[value="notation"]:checked').waitFor({ state: 'attached' })
      assert.deepEqual(await tabs.locator('input').evaluateAll(inputs => inputs.map(i => i.getAttribute('value'))), [
        'theory', 'sources', ...(n === 12 ? [] : ['solution']),
        ...(n >= 5 && n <= 11 ? ['lab', 'code'] : []), 'notation',
      ], String(n))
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
    const root = pathToFileURL('dist/index.html').href + '#/l7/'
    const tabs = page.locator('main header nav')
    const code = page.getByRole('region', { name: 'Исходный код' })
    const slider = page.getByRole('slider', { name: 'Пара корней' })
    await page.goto(root + 'lab')
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await slider.fill('4')
      await tabs.locator('label:has(input[value="code"])').click()
      await code.waitFor()
      assert.equal(page.url(), root + 'code')
      assert.equal(await page.getByRole('dialog').count(), 0)
      assert.ok(await slider.isHidden())
      await code.getByText('Файл целиком', { exact: true }).first().click()
      await code.getByText('root()', { exact: true }).click()
      const source = readFileSync('src/math/roots.ts', 'utf8')
      assert.equal(await code.locator('[data-line]').first().getAttribute('data-line'), String(source.split('export function root')[0].split('\n').length))
      assert.doesNotMatch(await code.locator('pre').innerText(), /import \{/)
      assert.equal(decodeURIComponent((await code.locator('a[download]').getAttribute('href'))!.split(',')[1]), source)
      await page.keyboard.press('Escape')
      assert.ok(await code.isVisible())
      await code.getByText('Общие', { exact: true }).click()
      assert.equal(await code.locator('a[download]').getAttribute('download'), 'common.ts')
      assert.match(await code.locator('pre').innerText(), /function bisect/)
      await code.getByText('Пример', { exact: true }).click()
      assert.equal(await code.locator('a[download]').getAttribute('download'), 'example.json')
      assert.equal(JSON.parse(await code.locator('pre').innerText()).eps, 0.0001)
      await tabs.locator('label:has(input[value="notation"])').click()
      const search = page.getByRole('searchbox', { name: 'Поиск по словарю' })
      await search.fill('H_l')
      assert.equal(page.url(), root + 'notation')
      await page.locator('main article tbody').getByText(/Левая ветвь/).waitFor()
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
