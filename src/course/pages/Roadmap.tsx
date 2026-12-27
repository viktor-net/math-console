import { useState } from 'react'
import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { ShimmerHint } from '@reon-iam/ui-kit/ShimmerHint'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { Check } from 'lucide-react'
import { chapters, link } from '../../chapters'
import { bookMode } from '../../print/bookMode'
import { MaterialRow } from '../components/Blocks'
import { exam, selectTopics, type Coverage, type ExamTopic } from '../exam'
import { GENERAL_MATERIALS } from '../materials'
import { TopicConnections } from './TopicConnections'
import styles from './Roadmap.module.css'

const mapMaterials = [
  ...GENERAL_MATERIALS,
  {
    href: './print/course.pdf',
    title: 'Распечатать весь курс',
    hint: 'Открыть один PDF со всеми 12 главами, словарём и материалами к экзамену',
  },
]

const labels = {
  covered: 'В лекциях',
  partial: 'Частично',
  review: 'В обзоре',
  special: 'Специальная часть',
}
const options = [
  { key: '0', label: 'Все разделы' },
  ...exam.map((s) => ({
    key: String(s.n),
    label: `${s.n}. ${s.title}`,
    labelClassName: styles.sectionOption,
  })),
]

function Mark({ state, inLegend = false }: { state: Coverage; inLegend?: boolean }) {
  return (
    <span className={`${styles.mark} ${styles[state]}`} aria-hidden="true">
      {!inLegend && (state === 'covered' || state === 'partial') && (
        <Check size={11} strokeWidth={3.5} />
      )}
    </span>
  )
}

function TopicList({ items }: { items: ExamTopic[] }) {
  return (
    <ul className={styles.topics}>
      {items.map((t) => (
        <li key={t.id}>
          <a
            href={t.lesson ? link(t.lesson) : `#/exam/${t.review}`}
            title={t.lesson ? `Открыть лекцию ${t.lesson}` : 'Открыть тему в обзоре'}
            aria-label={`${t.text}. ${labels[t.coverage]}${t.lesson ? ', лекция ' + t.lesson : ''}`}
          >
            <Mark state={t.coverage} />
            <span className={styles.topicText}>{t.text}</span>
            {t.lesson && <span className={styles.topicLink}>Л{t.lesson}</span>}
          </a>
        </li>
      ))}
    </ul>
  )
}

export default function Roadmap() {
  const [query, search] = useState('')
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
            <div className={styles.legend}>
              {(Object.keys(labels) as Coverage[]).map((state) => (
                <span key={state}>
                  <Mark state={state} inLegend />
                  {labels[state]}
                </span>
              ))}
            </div>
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
        </div>
        {!count && <p role="status">Совпадений нет. Измените запрос или выберите «Все разделы».</p>}
        <div className={styles.map}>
          {sections.map((s) => (
            <section key={s.n} className={styles.column}>
              <h3>{s.title}</h3>
              {s.n === 4 && (
                <p className={styles.note}>Специальная часть экзамена. Темы разобраны в обзоре.</p>
              )}
              {s.blocks.map((block) => (
                <div key={block.title} className={styles.block}>
                  <h4>{block.title}</h4>
                  <TopicList items={block.topics} />
                </div>
              ))}
            </section>
          ))}
        </div>
      </section>

      <TopicConnections />
    </>
  )
}
