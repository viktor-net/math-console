// KaTeX разрешает переносы между .katex-base. Если даже один такой фрагмент
// (например, матрица) шире колонки, соразмерно уменьшаем всю формулу.
type SetNarrow = (narrow: boolean) => void
type FormulaState = { setNarrow?: SetNarrow; width?: number }
const formulas = new WeakMap<Element, Map<HTMLElement, FormulaState>>()

const observer = new ResizeObserver((entries) => {
  // Шрифт KaTeX может изменить ширину символов, не меняя размеры строки.
  // После загрузки снова измеряем актуальные колонки, включая изменившиеся за это время.
  if (document.fonts.status === 'loading') {
    document.fonts.ready.then(() => {
      for (const { target } of entries) {
        const group = formulas.get(target)
        if (!group) continue
        for (const state of group.values()) state.width = undefined
        observer.unobserve(target)
        observer.observe(target)
      }
    })
  }
  const changes = new Map<HTMLElement, string>()
  for (const { target, contentRect } of entries) {
    if (!contentRect.width) continue
    for (const [formula, state] of formulas.get(target) ?? []) {
      const button = formula.previousElementSibling
      let width = contentRect.width
      if (button instanceof HTMLButtonElement && button.offsetWidth) {
        width -= button.offsetWidth
        if (formula instanceof HTMLDivElement) {
          width -= parseFloat(getComputedStyle(target).columnGap) || 0
        }
      }
      if (width <= 0) continue
      state.setNarrow?.(width < 540)
      const html = formula.querySelector<HTMLElement>('.katex-html')
      if (!html) continue
      const scale = parseFloat(html.style.fontSize) || 1
      const parts = html.querySelectorAll(':scope > .katex-base')
      const widest = Math.max(...Array.from(parts, (part) => part.getBoundingClientRect().width))
      // Если изменилась только высота, оставляем подошедший кегль.
      // Иначе округление ширины букв может вызвать колебания между двумя размерами.
      if (width === state.width && widest <= width) continue
      state.width = width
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
  // В flex-строке ширина самой формулы уменьшается вместе с кеглем.
  // Измеряем строку целиком: сетка уже оставила место для номера.
  // Без кнопки формула сама занимает всю колонку.
  const box =
    element instanceof HTMLDivElement && element.previousElementSibling instanceof HTMLButtonElement
      ? element.parentElement
      : element.closest('div, p, li, th, td, h3, section')
  if (!box) return
  let group = formulas.get(box)
  if (!group) {
    group = new Map()
    formulas.set(box, group)
    observer.observe(box)
  }
  group.set(element, { setNarrow })
  return () => {
    group.delete(element)
    if (!group.size) {
      observer.unobserve(box)
      formulas.delete(box)
    }
  }
}
