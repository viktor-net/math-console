import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { HelpButton } from '@reon-iam/ui-kit/HelpButton/HelpButton'
import { chapters, link } from '../../chapters'
import { dialogTitles } from '../../dialogTabs'
import { bookMode } from '../../print/bookMode'
import { Card, Section } from '../components/Blocks'
import { MB } from '../components/Tex'
import { connections, type Connection, type Source } from '../connections'
import { exam } from '../exam'
import { Symbols, Text } from '../Lesson'
import styles from './Roadmap.module.css'

const reviews = exam.flatMap(({ n, blocks }) =>
  blocks.flatMap(({ topics }) => topics.filter((t) => t.review).map((t) => ({ ...t, n }))),
)

function SourceLink({ source, full = false }: { source: Source; full?: boolean }) {
  const lesson = typeof source === 'number'
  // Одному подразделу обзора могут соответствовать несколько вопросов программы.
  const topics = lesson ? [] : reviews.filter((t) => t.review === source)
  const n = lesson ? source : topics[0].n
  const name = lesson ? `Лекция ${n}` : `Раздел ${n}`
  const title = lesson ? chapters[n - 1].title : topics.map((t) => t.text).join(' · ')
  const description = name + ' · ' + title
  return (
    <a href={lesson ? link(n) : `#/exam/${source}`} aria-label={description} title={description}>
      {full ? name : (lesson ? 'Л' : 'Р') + n}
    </a>
  )
}

function ConnectionGuide() {
  return (
    <div data-reading="" className={styles.guide}>
      <h3>Как одно понятие помогает решать разные задачи?</h3>
      <p>
        Выберите знакомую тему и попробуйте объяснить, где ещё она пригодится. В каждой карточке собраны
        материалы из нескольких частей курса. Их можно открывать в любом порядке.
      </p>
      {bookMode ? (
        <p>Л обозначает номер лекции, Р — раздел обзора «Остальное к экзамену».</p>
      ) : (
        <p>
          <strong>Л</strong> означает лекцию. Ссылка открывает вкладку «Теория».
          <strong> Р</strong> означает раздел программы экзамена. Ссылка ведёт сразу к нужному вопросу в
          обзоре «Остальное к экзамену».
        </p>
      )}
      <h4>Как прочитать карточку «Собственные значения»</h4>
      <dl>
        <dt>
          <SourceLink source={1} />
        </dt>
        <dd>В функциональном анализе узнаём, как оператор действует на собственный вектор.</dd>
        <dt>
          <SourceLink source={2} />
        </dt>
        <dd>По знакам собственных значений матрицы главной части определяем тип уравнения.</dd>
        <dt>
          <SourceLink source={5} />
        </dt>
        <dd>По спектральному радиусу матрицы итераций проверяем, сойдётся ли метод.</dd>
        <dt>
          <SourceLink source="schemes" />
        </dt>
        <dd>В теме «Разностные схемы» выясняем, какие колебания ошибки усиливаются на сетке.</dd>
      </dl>
      <p>
        {!bookMode && 'Нажмите на карточку, чтобы открыть подробный разбор. '}В разделе «Самопроверка»
        ответьте на вопрос самостоятельно, затем сверьтесь с объяснением ниже.
      </p>
    </div>
  )
}

function ConnectionDetails({ topic }: { topic: Connection }) {
  return (
    <div data-reading="" className={styles.lesson}>
      <h3>{topic.question}</h3>
      {topic.steps.map(({ title, source, text, formula, symbols, detail }, index) => (
        <section key={title}>
          <div className={styles.stepHeading}>
            <h4>
              {index + 1}. {title}
            </h4>
            {source !== undefined && <SourceLink source={source} full />}
          </div>
          <p>
            <Text value={text} />
          </p>
          {formula && <MB>{formula}</MB>}
          {symbols && <Symbols items={symbols} />}
          <p>
            <Text value={detail} />
          </p>
        </section>
      ))}
      <div className={styles.takeaway}>
        <h4>Короткий ответ на экзамене</h4>
        <p>
          <Text value={topic.result} />
        </p>
      </div>
      <h4>Самопроверка</h4>
      <p>{topic.check}</p>
      <h4>Ответ и объяснение</h4>
      <p>
        <Text value={topic.answer} />
      </p>
    </div>
  )
}

export function TopicConnections() {
  const [dialog, setDialog] = useState<Connection | 'guide' | null>(null)
  if (bookMode)
    return (
      <Section title="Связи между темами">
        <ConnectionGuide />
        {connections.map((topic) => (
          <Section key={topic.title} title={topic.title}>
            <p>
              <Text value={topic.text} />
            </p>
            <ConnectionDetails topic={topic} />
          </Section>
        ))}
      </Section>
    )
  return (
    <Section
      title="Связи между темами"
      titleAction={
        <HelpButton
          tone="blue"
          size="section"
          className={styles.help}
          aria-label="Справка по разделу «Связи между темами»"
          title="Как читать связи между темами"
          aria-haspopup="dialog"
          onClick={() => setDialog('guide')}
        />
      }
      aside={<span className={styles.key}>Л — лекция · Р — раздел обзора</span>}
    >
      <div className={styles.connections}>
        {connections.map((topic) => (
          <Card
            key={topic.title}
            color={`var(--s${topic.section})`}
            title={
              <Button
                type="button"
                className={styles.openCard}
                aria-haspopup="dialog"
                onClick={() => setDialog(topic)}
              >
                {topic.title}
              </Button>
            }
          >
            <div className={styles.explanation}>
              <p>
                <Text value={topic.text} />
              </p>
              <span className={styles.sources}>
                {topic.sources.map((source) => (
                  <SourceLink key={source} source={source} />
                ))}
              </span>
            </div>
          </Card>
        ))}
      </div>
      {dialog &&
        createPortal(
          <Dialog
            title={dialog === 'guide' ? dialogTitles.guide : dialog.tabTitle}
            wrapTitle
            size={dialog === 'guide' ? 'information' : { width: '790px', maxHeight: '90dvh' }}
            onClose={() => setDialog(null)}
          >
            {dialog === 'guide' ? <ConnectionGuide /> : <ConnectionDetails topic={dialog} />}
          </Dialog>,
          document.body,
        )}
    </Section>
  )
}
