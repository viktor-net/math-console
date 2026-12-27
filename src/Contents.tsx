import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Bookmark } from 'lucide-react'
import type { Mode } from './chapters'
import { formulaText } from './course/components/formulaText'
import s from './Contents.module.css'

type Item = { el: HTMLElement; label: string; id: string }

function readableText(el: Element) {
  const copy = el.cloneNode(true) as Element
  copy.querySelectorAll('button').forEach((button) => button.remove())
  copy.querySelectorAll('.katex').forEach((formula) => formula.replaceWith(formulaText(formula)))
  return copy.textContent.trim().replace(/\s+/g, ' ')
}

function sectionLabel(el: HTMLElement) {
  const title = el.dataset.tocLabel || el.getAttribute('aria-label')
  if (title) return title
  const heading = el.querySelector(':scope > h3 > span:last-child') ?? el
  return readableText(heading).replace(/^\d+(?:\.\d+)*\.?\s+/, '') || 'Раздел'
}

// Берём текст при открытии карточки, в том числе после изменения параметров расчёта.
function excerpt(el: HTMLElement) {
  if (el.matches('section, [data-task]')) {
    const paragraph = el.querySelector('p')
    return paragraph ? readableText(paragraph) : ''
  }
  const heading = el.closest('h2, h3, figcaption') ?? el
  const card = el.closest('[data-lab] section')
  let block = card ?? heading.nextElementSibling
  while (block && !block.matches('h2, [data-section-title]')) {
    const selector = 'p, li, table[data-columns] tbody td:nth-child(3), [data-line]'
    const sample = block.matches(selector) ? block : block.querySelector(selector)
    if (sample) return readableText(sample)
    const image = block.querySelector('[role="img"], svg[aria-label]')
    if (image) return image.getAttribute('aria-label') ?? ''
    if (card || block.matches('section, figure')) break
    block = block.nextElementSibling
  }
  return ''
}

function useOutline(path: string, mode: Mode) {
  const [items, setItems] = useState<Item[]>([])
  const [active, setActive] = useState(0)
  useLayoutEffect(() => {
    const main = document.querySelector('main')!
    let list: Item[] = []
    function update() {
      if (!window.scrollY || !list.length) {
        setActive(0)
        return
      }
      let i = list.length - 1
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        setActive(i)
        return
      }
      // В решении заголовок листов и подпись первой страницы стоят близко.
      const threshold = mode === 'solution' ? 48 : 100
      while (i > 0 && list[i].el.getBoundingClientRect().top > threshold) i--
      setActive(Math.max(0, i))
    }
    function collect() {
      const selector =
        mode === 'solution' && main.querySelector('[data-task]')
          ? '[data-task], #sheets [data-section-title]'
          : mode === 'solution'
            ? '[data-section-title],h3'
            : mode === 'lab'
              ? 'h2'
              : '[data-section-title]'
      const previous = new Map(list.map((item) => [item.el, item]))
      const next = Array.from(main.querySelectorAll<HTMLElement>(selector))
        .filter((el) => mode === 'lab' || !el.closest('[data-lab]'))
        .map((el) => {
          const label = sectionLabel(el)
          // При добавлении раздела сохраняем открытую подсказку и фокус.
          const item = previous.get(el)
          if (item?.label === label) return item
          // У листа PDF и у текста решения могут совпадать названия.
          const group = el.closest('#sheets') ? 'sheets' : mode
          return { el, label, id: path + '/' + group + '/' + label }
        })
      if (list.length && next.length === list.length && next.every((item, i) => item === list[i])) return
      list = next
      setItems(list)
    }
    collect()
    // Новые пункты решения появляются и после первого показа страницы.
    const heading =
      mode === 'lab'
        ? 'h2'
        : mode === 'solution'
          ? '[data-section-title], [data-task], h3'
          : '[data-section-title]'
    const observer = new MutationObserver((records) => {
      const changed = records.some((record) => {
        if (record.type === 'attributes') return true
        if (record.type === 'characterData') return record.target.parentElement?.closest(heading)
        return [...record.addedNodes, ...record.removedNodes].some(
          (node) => node instanceof Element && (node.matches(heading) || node.querySelector(heading)),
        )
      })
      if (changed) collect()
    })
    observer.observe(main, {
      childList: true,
      subtree: true,
      characterData: mode === 'lab',
      attributeFilter: ['data-toc-label'],
    })
    // Позиции известны после раскладки. Не измеряем всю страницу синхронно
    // при добавлении каждого фрагмента в MutationObserver.
    const resize = new ResizeObserver(update)
    resize.observe(main)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      observer.disconnect()
      resize.disconnect()
    }
  }, [path, mode])
  return { items, active }
}

const bookmarkKey = 'math-console.bookmarks'
function loadBookmarks() {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(bookmarkKey) ?? '[]'))
  } catch {
    return new Set<string>()
  }
}

export function Contents({ path, mode }: { path: string; mode: Mode }) {
  const { items, active } = useOutline(path, mode)
  const [bookmarks, setBookmarks] = useState(loadBookmarks)
  const [preview, setPreview] = useState<{ item: Item; text: string } | null>(null)
  const rail = useRef<HTMLElement>(null)
  const index = preview ? items.indexOf(preview.item) : -1
  const current = index < 0 ? active : index
  const open = index >= 0

  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) {
      if (!rail.current?.contains(event.target as Node)) setPreview(null)
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') setPreview(null)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  function toggleBookmark(id: string) {
    const next = new Set(bookmarks)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setBookmarks(next)
    try {
      localStorage.setItem(bookmarkKey, JSON.stringify([...next]))
    } catch {
      // При запрете локального хранилища закладки работают до перезагрузки страницы.
    }
  }

  function show(item: Item) {
    setPreview({ item, text: excerpt(item.el) })
  }

  function go({ el }: Item) {
    setPreview(null)
    window.scrollTo({
      top: window.scrollY + el.getBoundingClientRect().top - 28,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  if (!items.length) return null
  return (
    <nav
      ref={rail}
      className={s.rail}
      aria-label="Содержание"
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') setPreview(null)
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setPreview(null)
      }}
    >
      {items.map((item, i) => {
        const length = [1, 0.77, 0.55, 0.38][Math.abs(i - current)] ?? 0.24
        return (
          <Button
            key={item.id}
            type="button"
            className={s.mark}
            aria-label={item.label}
            aria-current={i === active ? 'location' : undefined}
            data-highlighted={current === i || undefined}
            data-bookmarked={bookmarks.has(item.id) || undefined}
            tabIndex={i === current ? 0 : -1}
            onPointerEnter={(e: React.PointerEvent) => {
              if (e.pointerType !== 'touch') show(item)
            }}
            onFocus={(e: React.FocusEvent) => {
              if (e.target.matches(':focus-visible')) show(item)
            }}
            onKeyDown={(e: React.KeyboardEvent) => {
              const targets: Record<string, number> = {
                ArrowUp: i - 1,
                ArrowDown: i + 1,
                Home: 0,
                End: items.length - 1,
              }
              const next = targets[e.key]
              if (next === undefined) return
              e.preventDefault()
              const mark = rail.current?.children[Math.max(0, Math.min(next, items.length - 1))]
              if (mark instanceof HTMLElement) mark.focus()
            }}
            onClick={(e: React.MouseEvent) => {
              if (
                e.nativeEvent instanceof PointerEvent &&
                e.nativeEvent.pointerType === 'touch' &&
                index !== i
              )
                show(item)
              else go(item)
            }}
          >
            <span style={{ transform: 'scaleX(' + length + ')' }} />
          </Button>
        )
      })}
      {open && preview && (
        <div className={s.preview} style={{ top: ((index + 0.5) / items.length) * 100 + '%' }}>
          <Button
            className={s.jump}
            aria-label={'Перейти к разделу «' + preview.item.label + '»'}
            onClick={() => go(preview.item)}
          >
            <strong>{preview.item.label}</strong>
            {preview.text && <span>{preview.text}</span>}
          </Button>
          <Button
            className={s.bookmark}
            aria-label="Закладка"
            aria-pressed={bookmarks.has(preview.item.id)}
            onClick={() => toggleBookmark(preview.item.id)}
          >
            <Bookmark aria-hidden="true" />
          </Button>
        </div>
      )}
    </nav>
  )
}
