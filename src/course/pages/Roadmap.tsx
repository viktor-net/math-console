import { useState } from 'react'
import { Boxes } from 'lucide-react'
import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { ShimmerHint } from '@reon-iam/ui-kit/ShimmerHint'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { chapters } from '../../chapters'
import { Progressive } from '../../Progressive'
import { prose } from '../../prose'
import { bookMode } from '../../print/bookMode'
import { MaterialRow } from '../components/Blocks'
import { exam, selectTopics } from '../exam'
import { GENERAL_MATERIALS } from '../materials'
import { LegendDialog, TopicLegend, TopicList, type Explanation } from './ExamTopics'
import { TopicConnections } from './TopicConnections'
import styles from './Roadmap.module.css'

const mapMaterials = [
  ...GENERAL_MATERIALS,
  {
    href: './print/course.pdf',
    title: 'Распечатать весь курс',
    hint: 'Открыть один PDF со всеми лекциями, словарём и материалами к экзамену',
  },
]

const options = [
  { key: '0', label: 'Все разделы' },
  ...exam.map((s) => ({
    key: String(s.n),
    label: `${s.n}. ${s.title}`,
    labelClassName: styles.sectionOption,
  })),
]

export default function Roadmap() {
  const [query, search] = useState('')
  const [explanation, explain] = useState<Explanation | null>(null)
  const [section, select] = useState('0')
  const { sections, count } = selectTopics(chapters, query, Number(section))
  const filter = options[Number(section)].label
  return (
    <>
      <section
        id="program"
        className={styles.program}
        aria-label="Карта кандидатского минимума"
        data-section-title
      >
        <div className={styles.toolbar}>
          <div className={styles.filters}>
            <TopicLegend explain={explain} />
            <SingleChoiceFilter
              groupLabel="Раздел программы экзамена"
              triggerLabel={'Раздел программы экзамена — ' + filter}
              label={section === '0' ? filter : 'Раздел ' + section}
              value={section}
              options={options}
              onChange={select}
            />
          </div>
          <div className={styles.searchGroup}>
            <div className={styles.search}>
              <SearchField
                label="Поиск по темам и лекциям"
                query={query}
                onQuery={search}
                count={count}
                showCount={false}
                placeholder="Поиск по темам и лекциям"
                shortPlaceholder="Поиск тем"
                fluid
              />
            </div>
            <span className={styles.count} aria-hidden="true">
              {count}
            </span>
          </div>
          {!bookMode && (
            <div className={styles.materials}>
              <MaterialRow items={mapMaterials} />
            </div>
          )}
        </div>
        <div className={styles.programHint}>
          <ShimmerHint align="start">
            Программа кандидатского экзамена состоит из {exam.length} разделов
          </ShimmerHint>
          {!bookMode && (
            <a href="#/graphs" className={styles.graphs}>
              <Boxes size={17} aria-hidden="true" />
              3D-графики
            </a>
          )}
        </div>
        {!count && <p role="status">Совпадений нет. Измените запрос или выберите «Все разделы».</p>}
        <div className={styles.map}>
          {sections.map((s) => (
            <section key={s.n} className={styles.column}>
              <h3>{prose(s.title)}</h3>
              {s.n === 4 && (
                <p className={styles.note}>Специальная часть экзамена</p>
              )}
              {s.blocks.map((block) => (
                <div key={block.title} className={styles.block}>
                  <h4>{prose(block.title)}</h4>
                  <TopicList items={block.topics} explain={explain} />
                </div>
              ))}
            </section>
          ))}
        </div>
      </section>

      {explanation && <LegendDialog selection={explanation} close={() => explain(null)} />}
      <Progressive first={0}>
        <TopicConnections />
      </Progressive>
    </>
  )
}
