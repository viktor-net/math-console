import { useContext } from 'react'
import { Section, Sub, Lead, Lecture, Answer, Thm, ReadingContext } from './components/Blocks'
import { M, MB } from './components/Tex'
import { ModelLink } from '../GraphLinks'
import { prose } from '../prose'
import { sections } from '../surface/catalog.ts'
import styles from './components/Blocks.module.css'

export type SymbolList = [notation: string, meaning: string][]

type Part = {
  slug: string
  title: string
  text: string
  theorem?: { title: string; text: string }
  formula?: string
  symbols?: SymbolList
  detail: string
  term?: string
  example?: string
}
export type LessonData = {
  lead: string
  parts: Part[]
  task?: string
  solution?: Part[]
  answer?: string
}

export function Text({ value, asNotation }: { value: string; asNotation?: boolean }) {
  return (
    <>
      {value.split('$').map((part, i) =>
        i % 2 ? (
          <M key={i} asNotation={asNotation}>
            {part}
          </M>
        ) : (
          prose(part)
        ),
      )}
    </>
  )
}

export function Symbols({ items }: { items: SymbolList }) {
  return (
    <dl className={styles.symbols} aria-label="Обозначения">
      {items.map(([notation, meaning]) => (
        <div key={notation}>
          <dt>
            <M asNotation>{notation}</M>
          </dt>
          <dd>
            <span aria-hidden="true"> — </span>
            <span>
              <Text value={meaning} asNotation />
            </span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Content({ part }: { part: Part }) {
  const formula = part.formula && <MB>{part.formula}</MB>
  return (
    <>
      <p className={part.term ? styles.definition : undefined}>
        {part.term && (
          <>
            <strong>{prose(part.term)}.</strong>{' '}
          </>
        )}
        <Text value={part.text} />
      </p>
      {part.theorem ? (
        <Thm>
          <p>
            <strong>{part.theorem.title}.</strong> <Text value={part.theorem.text} />
          </p>
          {formula}
        </Thm>
      ) : (
        formula
      )}
      {part.symbols && <Symbols items={part.symbols} />}
      <p>
        <Text value={part.detail} />
      </p>
      {part.example && (
        <p>
          <strong>Пример.</strong> <Text value={part.example} />
        </p>
      )}
    </>
  )
}

export function Lesson({ data, solution }: { data: LessonData; solution: boolean }) {
  const reading = useContext(ReadingContext)
  const topics = sections.find((s) => s.chapter === reading?.chapter)?.topics
  if (solution)
    return (
      <Section id="practice" title="Условие и решение">
        <p>
          <Text value={data.task!} />
        </p>
        {data.solution?.map((part) => (
          <Sub slug={part.slug} title={part.title} key={part.title}>
            <Content part={part} />
            {topics
              ?.filter((t) => t.solution === part.title)
              .map((t) => (
                <ModelLink key={t.models[0]} id={t.models[0]} />
              ))}
          </Sub>
        ))}
        {data.answer && (
          <Answer>
            <Text value={data.answer} />
          </Answer>
        )}
      </Section>
    )
  return (
    <Lecture>
      <Lead>
        <Text value={data.lead} />
      </Lead>
      {data.parts.map((part, i) => {
        return (
          <Section slug={part.slug} key={part.title} number={i + 1} title={part.title}>
            <Content part={part} />
          </Section>
        )
      })}
    </Lecture>
  )
}
