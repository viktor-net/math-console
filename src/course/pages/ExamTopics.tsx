import { createPortal } from 'react-dom'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { BookOpen, Check } from 'lucide-react'
import { link } from '../../chapters'
import { dialogTitles } from '../../dialogTabs'
import { bookMode } from '../../print/bookMode'
import { exam, topics, type Coverage, type ExamTopic } from '../exam'
import styles from './Roadmap.module.css'

const legend = {
  covered: {
    label: 'По лекциям',
    description:
      'Зелёным отмечены темы, которые преподаватель разобрал в лекциях и по которым готов полный конспект. Номер справа указывает на лекцию. В главе можно сверить конспект с оригиналом на вкладке «Материалы».',
  },
  independent: {
    label: 'Самостоятельный разбор',
    description:
      'Жёлтым отмечены вопросы программы, для которых в лекциях нет полного разбора. Мы подготовили объяснения самостоятельно. Значок книги ведёт к нужному месту в разделе «Остальное к экзамену».',
  },
  missing: {
    label: 'Нет разбора',
    description:
      'Красным отмечены вопросы программы, которых нет в лекциях преподавателя и для которых мы пока не подготовили разбор. Для каждого вопроса указано, чего именно не хватает.',
  },
  special: {
    label: 'Специальная часть',
    description:
      'Серым отмечены все вопросы четвёртого раздела программы «Комплексы программ и вычислительный эксперимент». Здесь цвет указывает на раздел экзамена. Нажмите на тему, чтобы открыть соответствующий материал в обзоре.',
  },
} satisfies Record<Coverage, { label: string; description: string }>

export type Explanation = { state: Coverage; topic?: ExamTopic }
type Explain = (selection: Explanation) => void

function Mark({ state, checked = false }: { state: Coverage; checked?: boolean }) {
  return (
    <span className={`${styles.mark} ${styles[state]}`} aria-hidden="true">
      {checked && (state === 'covered' || state === 'independent') && (
        <Check size={11} strokeWidth={3} />
      )}
    </span>
  )
}

export function TopicLegend({ explain }: { explain: Explain }) {
  return (
    <div className={styles.legend} role="group" aria-label="Легенда карты">
      {(Object.keys(legend) as Coverage[]).map((state) => {
        const content = (
          <>
            <Mark state={state} />
            {legend[state].label}
          </>
        )
        return bookMode ? (
          <span key={state}>{content}</span>
        ) : (
          <Button
            key={state}
            className={styles.legendButton}
            type="button"
            title="Пояснение и список тем"
            aria-haspopup="dialog"
            onClick={() => explain({ state })}
          >
            {content}
          </Button>
        )
      })}
    </div>
  )
}

function TopicLink({ topic }: { topic: ExamTopic }) {
  const { text, coverage, lesson, review } = topic
  if (!lesson && !review) return null
  const title = lesson ? 'Открыть лекцию ' + lesson : 'Открыть в разделе «Остальное к экзамену»'
  return (
    <a
      href={lesson ? link(lesson) : `#/exam/${review}`}
      title={title}
      aria-label={`${text}. ${legend[coverage].label}. ${title}`}
    >
      <span className={styles.topicText}>{text}</span>
      {lesson && <span className={styles.topicLink}>Л{lesson}</span>}
      {coverage === 'independent' && (
        <BookOpen className={styles.bookIcon} size={15} aria-hidden="true" />
      )}
    </a>
  )
}

export function TopicList({ items, explain }: { items: ExamTopic[]; explain: Explain }) {
  return (
    <ul className={styles.topics}>
      {items.map((topic) => {
        const state = topic.coverage
        const mark = <Mark state={state} checked />
        const gap = topic.gap && <span className={styles.topicText}>{topic.text}</span>
        return (
          <li key={topic.id} data-coverage={state}>
            {bookMode ? (
              <>
                {mark}
                {gap}
              </>
            ) : (
              <Button
                type="button"
                className={styles.topicMark}
                aria-haspopup="dialog"
                title={'Пояснение к отметке «' + legend[state].label + '»'}
                aria-label={`${legend[state].label}. Почему так отмечена тема «${topic.text}»?`}
                onClick={() => explain({ state, topic })}
              >
                {mark}
                {gap}
              </Button>
            )}
            {!topic.gap && <TopicLink topic={topic} />}
          </li>
        )
      })}
    </ul>
  )
}

export function LegendDialog({ selection, close }: { selection: Explanation; close: () => void }) {
  const { state, topic } = selection
  const { label, description } = legend[state]
  const items = topic ? [topic] : topics.filter((t) => t.coverage === state)
  return createPortal(
    <Dialog title={dialogTitles.legend} size="information" onClose={close}>
      <div className={styles.explanationPanel}>
        <h3>
          <Mark state={state} />
          {label}
        </h3>
        <p>{description}</p>
        {exam.map(({ n, title }) => {
          const section = items.filter((t) => t.section === n)
          if (!section.length) return null
          return (
            <section key={n}>
              <h4>
                {n}. {title}
              </h4>
              <ul className={styles.topics}>
                {section.map((item) => (
                  <li key={item.id}>
                    {item.gap ? (
                      <div>
                        <strong>{item.text}</strong>
                        <p>{item.gap}</p>
                      </div>
                    ) : (
                      <TopicLink topic={item} />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </Dialog>,
    document.body,
  )
}
