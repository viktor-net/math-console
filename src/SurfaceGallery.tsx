import { ArrowLeft, ArrowUpRight, Boxes } from 'lucide-react'
import { chapters } from './chapters'
import { link } from './routes'
import { TopicFigure } from './StudyFigure'
import { graphTitle, graphTopic, graphUrl, sections, type GraphKey } from './surface/catalog.ts'
import s from './SurfaceGallery.module.css'
import f from './StudyFigure.module.css'

const catalog = sections.map((group) => ({
  ...group,
  title: chapters.find((c) => c.n === group.chapter)!.title,
}))
const total = catalog.reduce((count, group) => count + group.models.length, 0)

export function SurfaceGallery({ current }: { current: GraphKey }) {
  const { group } = graphTopic(current)
  const { chapter, title } = catalog.find((item) => item.chapter === group.chapter)!
  return (
    <div className={s.gallery}>
      <header className={s.head}>
        <a className={f.link} href="#/map">
          <ArrowLeft size={16} aria-hidden="true" />
          Карта курса
        </a>
        <a className={f.link} href={link(chapter)}>
          Глава № {chapter} · {title}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      <div className={s.layout}>
        <nav className={s.list} aria-label="3D-графики по главам">
          <div className={s.title}>
            <Boxes size={21} aria-hidden="true" />
            <strong>3D-графики</strong>
            <span>
              {total} в {catalog.length} главах
            </span>
          </div>
          {catalog.map(({ chapter: n, title, models, name }) => (
            <div key={n} className={s.group} role="group" aria-label={name}>
              <a className={s.chapter} href={link(n)}>
                <span>Глава {n}.</span> {title}
              </a>
              <div className={s.models}>
                {models.map((id) => (
                  <a key={id} href={graphUrl(id)} aria-current={id === current ? 'page' : undefined}>
                    {models.length === 1 ? name : graphTitle(id)}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <TopicFigure key={chapter} selected={current} models={group.models} />
      </div>
    </div>
  )
}
