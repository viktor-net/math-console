import { Fragment, memo, useRef, useSyncExternalStore } from 'react'
import {
  Boxes,
  ChartScatter,
  CodeXml,
  FlaskConical,
  Grid3X3,
  Map,
  MessageCircleQuestionMark,
  Shapes,
  Menu,
  Orbit,
  Radical,
  Sigma,
  Waypoints,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { DialogLabel } from '@reon-iam/ui-kit/Dialog/DialogLabel'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { chapters } from './chapters'
import { link } from './routes'
import { reviewGroups, type ReviewKey } from './course/reviews'
import { SidebarGrid } from './SidebarGrid'
import s from './Navigation.module.css'

type MenuLink = { href: string; label: string; Icon: LucideIcon; n?: number }

export const references: MenuLink[] = [
  { href: '#/map', label: 'Карта кандидатского минимума', Icon: Map },
  { href: '#/notation', label: 'Словарь нотации', Icon: Sigma },
  { href: '#/graphs', label: 'Интерактивные модели', Icon: Shapes },
  { href: '#/discussion', label: 'Вопросы преподавателю', Icon: MessageCircleQuestionMark },
]

const reviewIcons: Record<ReviewKey, LucideIcon> = {
  processes: ChartScatter,
  systems: Waypoints,
  analysis: Radical,
  'ode-schemes': Grid3X3,
  models: Boxes,
  'nonlinear-dynamics': Orbit,
  programs: CodeXml,
  experiment: FlaskConical,
}

const groups = [
  {
    label: 'По лекциям',
    links: chapters.map((c) => ({ href: link(c.n), label: c.short, Icon: c.icon, n: c.n })),
  },
  ...reviewGroups.map(({ label, chapters }) => ({
    label,
    links: chapters.map(({ key, title }) => ({
      href: link(key),
      label: title,
      Icon: reviewIcons[key],
    })),
  })),
]
function option({ href, label, n }: MenuLink) {
  return { key: href, label: n ? label + ' · ' + n : label }
}
const options = references.map(option)
const optionGroups = groups.map(({ label, links }) => ({
  key: label,
  label,
  options: links.map(option),
}))
const chapterOptions = [...options, ...optionGroups.flatMap((group) => group.options)]

const compact = window.matchMedia('(max-width:960px),(max-height:550px)')
const short = window.matchMedia('(max-height:539px)')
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
export const Navigation = memo(function Navigation({ path }: { path: string }) {
  const size = useSyncExternalStore(subscribe, layout)
  const dialog = useRef<HTMLDialogElement>(null)
  const currentChapter = chapterOptions.find((option) => option.key === path)?.label ?? 'Выбрать главу'
  const lowMenu = (
    <div className={s.mobile}>
      <SingleChoiceFilter
        groupLabel="Выбрать главу"
        label={currentChapter}
        triggerLabel={'Выбрать главу — ' + currentChapter}
        value={path}
        options={options}
        groups={optionGroups}
        onChange={(href) => {
          dialog.current?.close()
          location.hash = href
        }}
      />
    </div>
  )
  function menuLink({ href, label, Icon, n }: MenuLink) {
    return (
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
        <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
        <DialogLabel className={s.label} text={label} />
        {n && (
          <small title={n === 12 ? 'Только теория' : 'Лекция и практическая работа № ' + n}>{n}</small>
        )}
      </a>
    )
  }
  const content = (
    <aside className={s.sidebar} aria-label="Навигация по курсу">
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
          {references.map(menuLink)}
          {groups.map(({ label, links }) => (
            <Fragment key={label}>
              <h2 className={s.divider}>{label}</h2>
              {links.map(menuLink)}
            </Fragment>
          ))}
        </nav>
      </div>
      <div className={s.footer}>
        <SidebarGrid />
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
})
