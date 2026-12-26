import { Section, Sub, Def, Note, Answer } from './components/Blocks'
import { M, MB } from './components/Tex'

type Part = {
  title: string
  text: string
  formula?: string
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

function Text({ value }: { value: string }) {
  return <>{value.split('$').map((part, i) => (i % 2 ? <M key={i}>{part}</M> : part))}</>
}

function Content({ part }: { part: Part }) {
  return (
    <>
      {part.term ? (
        <Def title={part.term}>
          <Text value={part.text} />
        </Def>
      ) : (
        <p>
          <Text value={part.text} />
        </p>
      )}
      {part.formula && <MB>{part.formula}</MB>}
      <p>
        <Text value={part.detail} />
      </p>
      {part.example && (
        <Note title="Проверка на примере">
          <Text value={part.example} />
        </Note>
      )}
    </>
  )
}

export function Lesson({ data, solution }: { data: LessonData; solution: boolean }) {
  if (solution)
    return (
      <Section id="practice" title="Условие и решение">
        <p>
          <Text value={data.task!} />
        </p>
        {data.solution?.map((part) => (
          <Sub title={part.title} key={part.title}>
            <Content part={part} />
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
    <>
      <p>
        <Text value={data.lead} />
      </p>
      {data.parts.map((part) => (
        <Section key={part.title} title={part.title}>
          <Content part={part} />
        </Section>
      ))}
    </>
  )
}
