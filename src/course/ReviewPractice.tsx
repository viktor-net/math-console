import { useLayoutEffect, useRef } from 'react'
import { chapters } from '../chapters'
import { link, topicLink } from '../routes'
import { bookMode } from '../print/bookMode'
import { Answer, Section, Steps, Sub, Task } from './components/Blocks'
import { Text } from './Lesson'
import { exam, topics } from './exam'
import { reviewGuides, questions } from './reviewSources'
import { exercises, reviewSheets } from './reviewTasks'
import type { ReviewChapter, ReviewTopic } from './reviews'
import a from '../App.module.css'
import styles from './ReviewPractice.module.css'

type Props = { chapter: ReviewChapter }

export function ReviewMaterials({ chapter, file }: Props & { file?: string }) {
  const guide = reviewGuides[chapter.key]
  const section = exam.find(({ n }) => n === chapter.section)!
  return (
    <article
      data-reading=""
      aria-label="Материалы экзамена"
      className={bookMode ? undefined : a.reading}
    >
      {(!file || file === 'program.pdf') && (
        <Section slug="program" title={`Раздел ${chapter.section}. ${section.title}`}>
          <p>{guide.focus}</p>
          <Sub slug="topics" title="Темы программы" inContents>
            <p>
              Программа экзамена, страница {chapter.section <= 2 ? 1 : 2}. Каждой теме соответствует
              задача на вкладке «Решение».
            </p>
            <ol>
              {chapter.topics.map((id) => {
                const topic = topics.find((t) => t.review === id)!
                return (
                  <li key={id}>
                    <a href={topicLink(id)}>{topic.text}</a>
                    {topic.note && <p>{topic.note}</p>}
                  </li>
                )
              })}
            </ol>
          </Sub>
          <Sub slug="lectures" title="Связанные лекции" inContents>
            <ul>
              {guide.lectures.map((n) => (
                <li key={n}>
                  <a href={link(n, 'sources')}>
                    Лекция {n}. {chapters[n - 1].title}
                  </a>
                </li>
              ))}
            </ul>
            <p>
              Задачи этой главы составлены для самопроверки по программе экзамена. Номера лекций
              указывают, где повторить необходимые понятия.
            </p>
          </Sub>
        </Section>
      )}
      {(!file || file === 'questions.pdf') && (
        <Section slug="questions" title="Вопросы и литература">
          <p>
            Номера соответствуют перечню на первой странице документа «Вопросы и литература». Здесь
            указаны связанные с главой части вопросов.
          </p>
          <ol>
            {guide.questions.map((n) => (
              <li key={n} value={n}>
                {questions[n]}
              </li>
            ))}
          </ol>
          <Sub slug="books" title="Книги из списка литературы" inContents>
            <ul>
              {guide.books.map((book) => (
                <li key={book}>{book}</li>
              ))}
            </ul>
            <p>
              Полный список основной и дополнительной литературы приведён на второй странице документа.
            </p>
          </Sub>
        </Section>
      )}
    </article>
  )
}

export function ReviewSolution({ chapter }: Props) {
  return (
    <article data-reading="" data-review-solution="" className={bookMode ? undefined : a.reading}>
      <Section id="practice" title="Задачи для самопроверки">
        <p>
          Задачи по теме «{chapter.title}» составлены по программе экзамена. Сначала решите задачу
          самостоятельно, затем сравните результат с проверкой.
        </p>
        {chapter.topics.map((id, i) => {
          const { title, task, steps, check, answer } = exercises[id]
          return (
            <Task n={String(i + 1)} key={id} title={title}>
              <p>
                <Text value={task} />
              </p>
              <Steps>
                {steps.map((step) => (
                  <li key={step}>
                    <Text value={step} />
                  </li>
                ))}
              </Steps>
              <p>
                <strong>Проверка.</strong> <Text value={check} />
              </p>
              <Answer>
                <Text value={answer} />
              </Answer>
              {!bookMode && <a href={topicLink(id)}>К теории по этой задаче</a>}
            </Task>
          )
        })}
      </Section>
    </article>
  )
}

// Масштабируется вся готовая сторона. Ширина строки и разбиение на страницы
// остаются теми же, что в печатной версии.
export function ReviewSheet({ chapter, index }: Props & { index: number }) {
  const preview = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = preview.current
    if (!box) return
    const resize = new ResizeObserver(([entry]) => {
      box.style.setProperty('--scale', String(entry.contentRect.width / 794))
    })
    resize.observe(box)
    return () => resize.disconnect()
  }, [])
  const sheets = reviewSheets(chapter)
  const topics: readonly ReviewTopic[] = chapter.topics
  const side = (
    <div data-review-sheet="" className={styles.side}>
      <div className={styles.heading}>
        <span>{chapter.section === 4 ? 'Специальная часть' : 'Самостоятельные разборы'}</span>
        <span>
          Лист {index + 1} из {sheets.length}
        </span>
      </div>
      <div className={styles.title}>{chapter.title}</div>
      {sheets[index].map((id) => {
        const { title, task, steps, check, answer } = exercises[id]
        return (
          <section key={id}>
            <strong className={styles.subject}>
              {topics.indexOf(id) + 1}) {title}
            </strong>
            <p>
              <Text value={task} />
            </p>
            {steps.map((step) => (
              <p key={step}>
                <Text value={step} />
              </p>
            ))}
            <p>
              <b>Проверка.</b> <Text value={check} />
            </p>
            <p>
              <b>Ответ.</b> <Text value={answer} />
            </p>
          </section>
        )
      })}
    </div>
  )
  return bookMode ? (
    side
  ) : (
    <div className={styles.preview} ref={preview}>
      {side}
    </div>
  )
}
