import { createContext } from 'react'
import { ArrowUpRight, Boxes } from 'lucide-react'
import { modes } from './dialogTabs'
import {
  chapterGraphUrl,
  graphTitle,
  graphTopic,
  graphUrl,
  sections,
  type GraphKey,
} from './surface/catalog.ts'
import s from './StudyFigure.module.css'

export const GraphTarget = createContext<GraphKey | null>(null)

export function ChapterGraphs({ chapter }: { chapter: number }) {
  const group = sections.find((s) => s.chapter === chapter)
  if (!group) return null
  const topics = group.topics.toSorted((a, b) => a.section - b.section)
  return (
    <nav className={s.shortcuts} aria-label="3D-графики главы">
      <a className={s.link} href={graphUrl(group.models[0])}>
        <Boxes size={16} aria-hidden="true" />
        3D-графики
      </a>
      {topics.flatMap(({ models, section, title }) =>
        models.map((id) => (
          <a
            key={id}
            href={chapterGraphUrl(id)}
            title={section + '. ' + title}
            onClick={(event) => {
              // Повторный переход по тому же адресу не вызывает hashchange.
              if (location.hash === event.currentTarget.hash) {
                event.currentTarget
                  .closest('article')
                  ?.querySelector(`[data-surface="${id}"]`)
                  ?.scrollIntoView()
              }
            }}
          >
            {graphTitle(id)}
          </a>
        )),
      )}
    </nav>
  )
}

export function GraphLinks({ id, from }: { id: GraphKey; from: 'gallery' | 'theory' | 'practice' }) {
  const { section, title, practice } = graphTopic(id)
  return (
    <div className={s.links}>
      {from !== 'theory' && (
        <a className={s.link} href={chapterGraphUrl(id)}>
          {modes.theory} · {section}. {title}
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      )}
      {practice && from !== 'practice' && (
        <a className={s.link} href={chapterGraphUrl(id, practice[0])}>
          {modes[practice[0]]} · {practice[1]}
          <ArrowUpRight size={15} aria-hidden="true" />
        </a>
      )}
      {from !== 'gallery' && (
        <a className={s.link} href={graphUrl(id)}>
          <Boxes size={16} aria-hidden="true" />
          Все 3D-графики
        </a>
      )}
    </div>
  )
}
