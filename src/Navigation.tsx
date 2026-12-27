import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ChevronLeft, ChevronRight, Sigma, Map, NotebookText, Menu, X } from 'lucide-react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { DialogLabel } from '@reon-iam/ui-kit/Dialog/DialogLabel'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { chapters, link, type Mode } from './chapters'
import { Surface } from './Surface'
import s from './Navigation.module.css'

export const references = [
  { href: '#/map', label: 'Карта кандидатского минимума', Icon: Map },
  { href: '#/notation', label: 'Словарь нотации', Icon: Sigma },
  { href: '#/exam', label: 'Остальное к экзамену', Icon: NotebookText },
]
type Item = { el: HTMLElement; label: string }
function useOutline(path: string, mode: Mode) {
  const [items, setItems] = useState<Item[]>([])
  const [active, setActive] = useState(0)
  useLayoutEffect(() => {
    const main = document.querySelector('main')!
    let list: Item[] = []
    function update() {
      let i = list.length - 1
      if (
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      ) {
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
      list = Array.from(main.querySelectorAll<HTMLElement>(selector))
        .filter((el) => mode === 'lab' || !el.closest('[data-lab]'))
        .map((el) => {
        const section = el.dataset.tocLabel || el.getAttribute('aria-label')
        if (section) return { el, label: section }
        const copy = el.cloneNode(true) as HTMLElement
        if (el.dataset.task) copy.replaceChildren(copy.firstElementChild!.lastElementChild!)
        copy.querySelectorAll('.katex-mathml').forEach((n) => n.remove())
        const label =
          copy.textContent
            ?.trim()
            .replace(/^\d+(?:\.\d+)*\.?\s+/, '')
            .replace(/\s+/g, ' ') || 'Раздел'
        return { el, label }
      })
      setItems(list)
      update()
    }
    collect()
    const observer = new MutationObserver((records) => {
      if (
        records.some((r) =>
          [...r.addedNodes, ...r.removedNodes].some(
            (el) =>
              el instanceof HTMLElement &&
              (el.matches('h2,[data-section-title]') || el.querySelector('h2,[data-section-title]')),
          ),
        )
      )
        collect()
    })
    if (mode === 'lab' || mode === 'sources' || mode === 'notation' || mode === 'code' || path === '#/notation')
      observer.observe(main, { childList: true, subtree: true })
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      window.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [path, mode])
  return { items, active }
}

const compact = window.matchMedia('(max-width:960px),(max-height:550px)')
const short = window.matchMedia('(max-height:420px)')
function subscribe(notify: () => void) {
  compact.addEventListener('change', notify)
  short.addEventListener('change', notify)
  return () => {
    compact.removeEventListener('change', notify)
    short.removeEventListener('change', notify)
  }
}
function layout() {
  return short.matches ? 'low' : compact.matches ? 'mobile' : 'wide'
}
export function Navigation({ path, mode }: { path: string; mode: Mode }) {
  const { items, active } = useOutline(path, mode)
  const size = useSyncExternalStore(subscribe, layout)
  const dialog = useRef<HTMLDialogElement>(null)
  const pane = useRef<HTMLDivElement>(null)
  const [count, resize] = useState(6)
  const [page, setPage] = useState(0)
  useLayoutEffect(() => {
    const el = pane.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => {
      const h = parseFloat(getComputedStyle(el).lineHeight)
      // Высота блока с дробным шагом строк может округлиться вниз на долю пикселя.
      if (h > 0) resize(Math.max(1, Math.floor((entry.contentRect.height + 0.1) / h)))
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [size])
  useLayoutEffect(() => setPage(Math.max(0, Math.floor(active / count))), [active, count, items])
  const start = page * count
  const links: ((typeof references)[number] & { n?: number })[] = [
    ...references.slice(0, 2),
    ...chapters.map((c) => ({ href: link(c.n), label: c.short, Icon: c.icon, n: c.n })),
    references[2],
  ]
  function go(i: number) {
    dialog.current?.close()
    const el = items[i]?.el
    if (!el) return
    window.scrollTo({
      top: window.scrollY + el.getBoundingClientRect().top - 28,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  const chapterOptions = links.map(({ href, label, n }) => ({
    key: href,
    label: n ? label + ' · ' + n : label,
  }))
  const currentChapter = chapterOptions.find((option) => option.key === path)?.label ?? 'Выбрать главу'
  const lowMenu = (
    <div className={s.mobile}>
      <SingleChoiceFilter
        groupLabel="Выбрать главу"
        label={currentChapter}
        triggerLabel={'Выбрать главу — ' + currentChapter}
        value={path}
        options={chapterOptions}
        onChange={(href) => {
          dialog.current?.close()
          location.hash = href
        }}
      />
      {!!items.length && (
        <SingleChoiceFilter
          groupLabel="Содержание"
          label="Содержание"
          value={String(active)}
          options={items.map(({ label }, i) => ({ key: String(i), label }))}
          onChange={(value) => go(Number(value))}
        />
      )}
    </div>
  )
  const content = (
    <aside className={s.sidebar} aria-label="Главы и содержание главы">
      <a
        className={s.brand}
        href="#/map"
        onClick={() => {
          dialog.current?.close()
          window.scrollTo(0, 0)
        }}
      >
        Вычислительная <b>консоль</b>
      </a>
      <div className={s.chapters}>
        <nav aria-label="Главы по учебным материалам">
          {links.map(({ href, label, Icon, n }) => (
            <a
              href={href}
              key={href}
              title={label}
              aria-current={path === href ? 'page' : undefined}
              onClick={() => {
                dialog.current?.close()
                if (location.hash === href) window.scrollTo(0, 0)
              }}
            >
              <Icon size={15} strokeWidth={1.7} />
              <DialogLabel className={s.label} text={label} />
              {n && (
                <small title={n === 12 ? 'Только теория' : 'Лекция и практическая работа № ' + n}>
                  {n}
                </small>
              )}
            </a>
          ))}
        </nav>
      </div>
      <div className={s.sections}>
        <div className={s.heading}>
          Содержание
          {items.length > count && (
            <div className={s.steps}>
              <button aria-label="Предыдущие разделы" disabled={!page} onClick={() => setPage(page - 1)}>
                <ChevronLeft />
              </button>
              <button
                aria-label="Следующие разделы"
                disabled={start + count >= items.length}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
        <div
          ref={pane}
          className={s.toc}
          style={{ flexBasis: `calc(${Math.max(1, items.length)} * var(--section-row))` }}
        >
          {items.slice(start, start + count).map(({ label }, i) => (
            <button
              type="button"
              key={i + start}
              title={label}
              aria-current={active === start + i ? 'location' : undefined}
              onClick={() => go(start + i)}
            >
              <DialogLabel className={s.label} text={label} />
            </button>
          ))}
          {!items.length && <DialogLabel className={s.empty} text="Нет отдельных разделов" />}
        </div>
        <div className={s.footer}>
          <Surface />
          <div className={s.subject}>
            Математическое моделирование
            <br />
            Численные методы
            <br />
            Комплексы программ
          </div>
        </div>
      </div>
    </aside>
  )
  if (size === 'wide') return content
  return (
    <>
      <div className={s.bar}>
        <Button aria-label="Меню" onClick={() => dialog.current?.showModal()}>
          <Menu size={19} />
          Меню
        </Button>
        <a className={s.brand} href="#/map">
          Вычислительная <b>консоль</b>
        </a>
      </div>
      <dialog
        ref={dialog}
        className={s.drawer}
        aria-label="Навигация по курсу"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close()
        }}
      >
        <Button className={s.close} aria-label="Закрыть меню" onClick={() => dialog.current?.close()}>
          <X size={18} />
        </Button>
        {size === 'low' ? lowMenu : content}
      </dialog>
    </>
  )
}
