// Диапазон даёт отдельные прямоугольники для фрагментов между переносами.
// Нас интересует правый край каждой строки, включая видимый дефис.
function measure(block: HTMLElement) {
  const { left, width, height } = block.getBoundingClientRect()
  const range = document.createRange()
  range.selectNodeContents(block)
  const lines = new Map<number, number>()
  for (const rect of range.getClientRects()) {
    if (rect.width) lines.set(rect.top, Math.max(lines.get(rect.top) ?? 0, rect.right - left))
  }
  const lengths = [...lines.values()]
  const last = lengths.pop() ?? 0
  const missing = Math.min(width / 3, 160) - last
  const justify = lengths.length > 0 && lengths.every((line) => line >= width * 0.91)
  let inset = 0
  if (lengths.length && missing > 0) {
    // Распределяем недостающую длину между предыдущими строками с учётом
    // уже свободного места. Ограничиваем сдвиг для коротких абзацев.
    const spare = lengths.reduce((sum, length) => sum + width - length, 0)
    inset = Math.min(width * 0.22, (missing + spare) / lengths.length)
  }
  return { block, height, justify, inset }
}

// Читаем размеры сразу у всей порции строк, без перевёрстки после каждой.
function fit(blocks: HTMLElement[]) {
  for (const block of blocks) {
    delete block.dataset.lines
    block.style.removeProperty('--line-inset')
  }
  const measured = blocks.map(measure)
  for (const { block, inset, justify } of measured) {
    if (inset) block.dataset.lines = 'compact'
    else if (justify) block.dataset.lines = 'justify'
  }
  // Слегка уплотняем набор только там, где это убирает целую строку.
  const remaining = measured.filter(
    ({ block, inset, height }) => inset > 0 && block.getBoundingClientRect().height >= height,
  )
  for (const { block, inset } of remaining) {
    delete block.dataset.lines
    block.style.setProperty('--line-inset', inset + 'px')
  }
}

const widths = new WeakMap<HTMLElement, number>()
const observer = new ResizeObserver((entries) => {
  // Изменение высоты и внутренних отступов не меняет ширину колонки.
  const changed: HTMLElement[] = []
  for (const { target, borderBoxSize } of entries) {
    const width = borderBoxSize[0].inlineSize
    if (!(target instanceof HTMLElement) || !width || widths.get(target) === width) continue
    widths.set(target, width)
    changed.push(target)
  }
  if (changed.length) {
    document.fonts.ready.then(() => fit(changed.filter((block) => widths.has(block))))
  }
})

export function fitExplanation(block: HTMLDivElement | null) {
  if (!block) return
  observer.observe(block, { box: 'border-box' })
  return () => {
    observer.unobserve(block)
    widths.delete(block)
  }
}
