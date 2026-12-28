import { createContext, useContext } from 'react'
import { ArrowUpRight, Shapes } from 'lucide-react'
import { bookMode } from './print/bookMode'
import {
  chapterGraphUrl,
  graphTitle,
  graphTopic,
  graphUrl,
  modelEntry,
  type ModelKey,
} from './surface/catalog.ts'
import s from './StudyFigure.module.css'

export const GraphTarget = createContext<ModelKey | null>(null)

const labels: Partial<Record<ModelKey, string>> = {
  length: 'Единичные шары в трёх нормах',
  wave: 'Колебания, остывание и стационарное поле',
  first: 'Конкуренция двух видов',
  heat: 'Нагрев стержня и граничные условия',
  predator: 'Хищник и жертва во времени и на фазовой плоскости',
  applicants: 'Вероятность набора 75 студентов',
  algorithm: 'Геометрия четырёх методов уточнения корня',
}

export function ModelLink({
  id,
  lab = false,
  section,
}: {
  id: ModelKey
  lab?: boolean
  section?: number
}) {
  const target = useContext(GraphTarget)
  if (bookMode) return null
  const topic = graphTopic(id)
  const legacy =
    lab &&
    target &&
    graphTopic(target).legacy &&
    graphTopic(target).group.chapter === topic.group.chapter
  const ids = topic.models
  const current = target && (ids.includes(target) || legacy) ? target : id
  const entry = modelEntry(current, section)
  return (
    <div data-models={ids.join(' ')} data-model-section={section} className={lab ? s.labLink : s.inline}>
      <a className={s.link} href={entry.href}>
        <Shapes size={16} aria-hidden="true" />
        <span>
          {lab ? 'Модель' : 'Интерактивная модель'} ·{' '}
          {entry.title ?? labels[current] ?? graphTitle(current)}
        </span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  )
}

export function RelatedLinks({
  id,
  chapterTitle,
  source,
}: {
  id: ModelKey
  chapterTitle: string
  source?: string
}) {
  const { group, section, title, related, practice, solution, legacy } = graphTopic(id)
  const solutions = solution ?? (practice?.[0] === 'solution' ? practice[1] : undefined)
  return (
    <nav className={s.related} aria-label="Связанные темы">
      <a className={s.breadcrumb} href={chapterGraphUrl(id)}>
        <span className={s.number}>Глава {group.chapter}.</span> {chapterTitle}
        <span className={s.separator}> · </span>
        <span className={s.topic}>
          <span className={s.number}>Тема {section}.</span> {title}
          <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      </a>
      {related && (
        <div className={s.more}>
          {related.map(([n, name]) => (
            <a key={n} className={s.link} href={chapterGraphUrl(id, 'theory', n)}>
              {n}. {name}
            </a>
          ))}
        </div>
      )}
      {(source || practice || solutions) && (
        <div className={s.more}>
          {source && <span>{source} · вариант 2</span>}
          {solutions && (
            <a
              className={s.link}
              aria-label={'Решение · ' + solutions}
              title={solutions}
              href={chapterGraphUrl(id, 'solution')}
            >
              Решение
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
          {practice?.[0] === 'lab' && (
            <a
              className={s.link}
              aria-label={'Расчёт · ' + practice[1]}
              title={practice[1]}
              href={chapterGraphUrl(id, 'lab')}
            >
              Расчёт
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
          {legacy && (
            <a className={s.link} href={graphUrl(group.models[0])}>
              К основной модели главы
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      )}
    </nav>
  )
}
