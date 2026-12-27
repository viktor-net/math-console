// KaTeX разрешает переносы между .katex-base. Если даже один такой фрагмент
// (например, матрица) шире колонки, соразмерно уменьшаем всю формулу.
type SetNarrow = (narrow: boolean) => void
const formulas = new WeakMap<Element, Map<HTMLElement, SetNarrow | undefined>>()

const observer = new ResizeObserver((entries) => {
  const changes = new Map<HTMLElement, string>()
  for (const { target, contentRect } of entries) {
    if (!contentRect.width) continue
    for (const [formula, setNarrow] of formulas.get(target) ?? []) {
      // У выносной формулы flex уже вычел ширину кнопки из измеряемого блока.
      const button = formula.previousElementSibling
      const reserved =
        formula instanceof HTMLSpanElement && button instanceof HTMLButtonElement
          ? button.offsetWidth
          : 0
      const width = contentRect.width - reserved
      if (width <= 0) continue
      setNarrow?.(width < 540)
      const html = formula.querySelector<HTMLElement>('.katex-html')
      if (!html) continue
      const scale = parseFloat(html.style.fontSize) || 1
      const parts = html.querySelectorAll(':scope > .katex-base')
      const widest = Math.max(...Array.from(parts, (part) => part.getBoundingClientRect().width))
      const natural = widest / scale
      // Небольшой запас учитывает округление размеров индексов и дробей.
      const next = natural > width ? (width * 0.97) / natural : 1
      if (Math.abs(next - scale) > 0.003) changes.set(html, next === 1 ? '' : next.toFixed(3) + 'em')
    }
  }
  if (!changes.size) return
  requestAnimationFrame(() => {
    for (const [html, size] of changes) html.style.fontSize = size
  })
})

export function watchFormula(element: HTMLElement | null, setNarrow?: SetNarrow) {
  if (!element) return
  // Для строчной формулы доступна ширина абзаца или ячейки, для выносной
  // ширину уже ограничивает сетка, оставляющая место для номера.
  const box = element.closest('div, p, li, th, td, h3, section')
  if (!box) return
  let group = formulas.get(box)
  if (!group) {
    group = new Map()
    formulas.set(box, group)
    observer.observe(box)
  }
  group.set(element, setNarrow)
  return () => {
    group.delete(element)
    if (!group.size) {
      observer.unobserve(box)
      formulas.delete(box)
    }
  }
}
