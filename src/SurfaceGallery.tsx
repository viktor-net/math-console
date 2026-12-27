import { ArrowLeft, ArrowUpRight, Boxes } from 'lucide-react'
import { Choice, Steps } from './Controls'
import { OptimizationSurface, useSearchPath } from './OptimizationSurface'
import { StudyFigure } from './StudyFigure'
import { graphUrl, sections, type GraphKey } from './surface/catalog.ts'
import s from './SurfaceGallery.module.css'
import f from './StudyFigure.module.css'

function SearchFigure() {
  const { surface, choose, steps } = useSearchPath()
  return (
    <section className={f.figure} data-surface="search">
      <div className={f.caption}>
        <h2>Два минимума и седловая точка</h2>
      </div>
      <div className={f.equation}>f(x, y) = x⁴ + y² − 3xy</div>
      <OptimizationSurface {...surface} />
      <div className={s.method}>
        <Choice
          label="Метод"
          items={surface.results.map((r) => r.name)}
          index={surface.chosen}
          set={choose}
        />
        <Steps {...steps} />
      </div>
      <p className={f.note}>
        Из точки (−1, 3) метод Ньютона приходит в левый минимум, два других метода — в правый. При высоте
        сечения 0 линии уровня встречаются в седловой точке.
      </p>
    </section>
  )
}

export function SurfaceGallery({ current }: { current: GraphKey }) {
  const chapter = sections.findIndex((s) => s.models.includes(current)) + 1
  const group = sections[chapter - 1]
  const mode = current === 'heat' ? '/solution' : chapter >= 5 && chapter <= 11 ? '/lab' : ''
  const total = sections.reduce((n, section) => n + section.models.length, 0)
  return (
    <div className={s.gallery}>
      <header className={s.head}>
        <a className={f.link} href="#/map">
          <ArrowLeft size={16} />
          Карта курса
        </a>
        <a
          className={f.link}
          href={'#/l' + chapter + mode + (current === 'search' ? '' : '?graph=' + current)}
        >
          Глава № {chapter} · {mode === '/lab' ? 'Расчёт' : mode ? 'Решение' : 'Теория'}
          <ArrowUpRight size={16} />
        </a>
      </header>
      <div className={s.layout}>
        <nav className={s.list} aria-label="3D-графики по главам">
          <div className={s.title}>
            <Boxes size={21} />
            <strong>3D-графики</strong>
            <span>{total}</span>
          </div>
          {sections.map(({ models, name }, i) => (
            <a
              key={name}
              href={graphUrl(i + 1 === chapter ? current : models[0])}
              aria-current={i + 1 === chapter ? 'page' : undefined}
            >
              <span>{i + 1}</span>
              {name}
            </a>
          ))}
        </nav>
        {current === 'search' ? (
          <SearchFigure />
        ) : (
          <StudyFigure
            key={chapter}
            selected={current}
            models={group.models.filter((id) => id !== 'search')}
          />
        )}
      </div>
    </div>
  )
}
