import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { chapters } from './chapters'
import { Tabs } from './Controls'
import { RelatedLinks } from './GraphLinks'
import { ApplicantsModel, RatingsModel } from './DistributionModels'
import { PredatorDynamics } from './ModelDynamics'
import { Iterations, Roots, Series } from './pages/Equations'
import { OneVariable } from './pages/Optimization'
import { guides } from './course/graphExamples'
import { SearchFigure, StudyFigure } from './StudyFigure'
import {
  graphTopic,
  graphTitle,
  graphUrl,
  shortNames,
  sections,
  isExperiment,
  studies,
  type ModelKey,
} from './surface/catalog.ts'
import s from './SurfaceGallery.module.css'
import f from './StudyFigure.module.css'

const catalog = sections.map((group) => ({
  ...group,
  title: chapters.find((c) => c.n === group.chapter)!.title,
}))
const options = catalog.map((g) => ({ key: graphUrl(g.models[0]), label: g.chapter + '. ' + g.name }))

function Model({ id, method }: { id: ModelKey; method?: number }) {
  switch (id) {
    case 'applicants':
      return <ApplicantsModel />
    case 'ratings':
      return <RatingsModel />
    case 'iterations':
      return <Iterations compact />
    case 'approximation':
      return <Series compact trig={false} />
    case 'algorithm':
      return <Roots compact initial={method} />
    case 'interval':
      return <OneVariable compact scheme={false} initial={method} />
    case 'predator':
      return <PredatorDynamics />
    case 'search':
      return <SearchFigure initial={method} />
    default:
      return <StudyFigure id={id} />
  }
}

export function SurfaceGallery({ current, method }: { current: ModelKey; method?: number }) {
  const { group, legacy } = graphTopic(current)
  const { models, chapter } = group
  const guide = guides[current]
  const formula =
    current === 'search'
      ? 'f(x, y) = x⁴ + y² − 3xy'
      : isExperiment(current)
        ? guide.formula
        : studies[current].formula
  return (
    <div className={s.gallery}>
      <div className={s.compact}>
        <SingleChoiceFilter
          groupLabel="Модели по главам"
          triggerLabel="Выбрать главу модели"
          value={graphUrl(models[0])}
          label={legacy ? graphTitle(current) : options[chapter - 1].label}
          options={options}
          onChange={(href) => {
            location.hash = href
          }}
        />
      </div>
      <figure className={f.figure} data-surface={current}>
        <figcaption className={f.caption}>
          <RelatedLinks id={current} chapterTitle={catalog[chapter - 1].title} source={guide.source} />
          {!legacy && models.length > 1 && (
            <Tabs
              label="Модель"
              labels={models.map((id) => shortNames[id] ?? graphTitle(id))}
              index={models.indexOf(current)}
              set={(i) => {
                location.hash = graphUrl(models[i])
              }}
            />
          )}
          <h2>{graphTitle(current)}</h2>
        </figcaption>
        <p className={s.question}>{guide.question}</p>
        {formula && (
          <div className={f.equation}>
            {formula.split(/ {2,}/).map((part) => (
              <span key={part}>{part}</span>
            ))}
          </div>
        )}
        <p className={f.note}>{guide.action}</p>
        <Model key={chapter + '-' + method} id={current} method={method} />
        <div className={s.reason}>
          <h3>Обоснование</h3>
          <p className={f.note}>{guide.reason}</p>
        </div>
      </figure>
      <nav className={s.list} aria-label="Модели по главам">
        <h2 className={s.title}>Интерактивные модели</h2>
        {catalog.map(({ chapter: n, title, models, name }) => (
          <a
            key={n}
            className={s.group}
            href={graphUrl(models[0])}
            aria-current={n === chapter ? 'page' : undefined}
          >
            <strong>{name}</strong>
            <span>
              Глава {n}. {title}
            </span>
          </a>
        ))}
      </nav>
    </div>
  )
}
