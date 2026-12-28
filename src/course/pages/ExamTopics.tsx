import { link, topicLink } from '../../routes'
import { createPortal } from 'react-dom'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { DialogLabel } from '@reon-iam/ui-kit/Dialog/DialogLabel'
import { BookOpen, Check } from 'lucide-react'
import { dialogTitles } from '../../dialogTabs'
import { bookMode } from '../../print/bookMode'
import { prose } from '../../prose'
import { exam, topics, type Coverage, type ExamTopic } from '../exam'
import { chapterForTopic } from '../reviews'
import styles from './Roadmap.module.css'

const legend = {
  covered: {
    label: 'По лекциям',
    description:
      'Зелёным отмечены темы, которые преподаватель дал в лекциях и мы полностью разобрали в конспекте. Номер справа указывает на лекцию. Её оригинал доступен на вкладке «Материалы».',
  },
  independent: {
    label: 'Самостоятельно',
    description:
      'Жёлтым отмечены вопросы программы, которые мы разобрали самостоятельно. В лекциях преподавателя они только упомянуты или отсутствуют. Название темы и значок книги ведут к нужному месту в главе из группы «Самостоятельные разборы».',
  },
  missing: {
    label: 'Нет разбора',
    description:
      'Красным отмечены вопросы программы, которых нет в лекциях преподавателя. Самостоятельного разбора для них пока тоже нет.',
  },
  special: {
    label: 'Специальная часть',
    description:
      'Серым отмечены все вопросы раздела 4. Нажмите на тему, чтобы открыть её в главе «Комплексы программ» или «Вычислительный эксперимент».',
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

function TopicLink({ topic, compact = false }: { topic: ExamTopic; compact?: boolean }) {
  const { text, coverage, lesson, review } = topic
  const chapter = review && chapterForTopic(review)
  if (!lesson && !chapter) return null
  const title = chapter ? `Открыть в главе «${chapter.title}»` : 'Открыть лекцию ' + lesson
  return (
    <a
      href={lesson ? link(lesson) : topicLink(review!)}
      title={compact ? `${text}. ${title}` : title}
      aria-label={`${text}. ${legend[coverage].label}. ${title}`}
    >
      {compact ? (
        <DialogLabel className={styles.topicText} text={text} />
      ) : (
        <span className={styles.topicText}>{prose(text)}</span>
      )}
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
        const hint = 'Пояснение к отметке «' + legend[state].label + '»'
        return (
          <li key={topic.id} data-coverage={state}>
            {bookMode ? (
              <>
                {mark}
                {topic.gap && <span className={styles.topicText}>{topic.text}</span>}
              </>
            ) : (
              <Button
                type="button"
                className={styles.topicMark}
                aria-haspopup="dialog"
                title={topic.gap ? `${topic.text}. ${hint}` : hint}
                aria-label={`${legend[state].label}. Почему так отмечена тема «${topic.text}»?`}
                onClick={() => explain({ state, topic })}
              >
                {mark}
                {topic.gap && <DialogLabel className={styles.topicText} text={topic.text} />}
              </Button>
            )}
            {!topic.gap && <TopicLink topic={topic} compact={!bookMode} />}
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
        <p>{prose(description)}</p>
        {exam.map(({ n, title }) => {
          const section = items.filter((t) => t.section === n)
          if (!section.length) return null
          return (
            <section key={n}>
              <h4>
                {n}. {prose(title)}
              </h4>
              <ul className={styles.topics}>
                {section.map((item) => (
                  <li key={item.id}>
                    {item.gap ? (
                      <div>
                        <strong>{prose(item.text)}</strong>
                        <p>{prose(item.gap)}</p>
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
        {topic?.note && <p>{prose(topic.note)}</p>}
        {topic?.lesson && (
          <p>
            <a href={link(topic.lesson, 'sources')}>Материалы преподавателя к лекции {topic.lesson}</a>
          </p>
        )}
      </div>
    </Dialog>,
    document.body,
  )
}
