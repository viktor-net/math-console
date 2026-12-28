// Ссылка ведёт в главу с теорией, решением и материалами либо в обзор экзамена.
export type Source = number | 'exam' | 'base'

export const kinds = {
  direct: 'Прямой аналог',
  implementation: 'Реализация',
  analogy: 'Смысловая аналогия',
}

export type CodeExample = {
  kind: keyof typeof kinds
  cs: string
  input: string
  operation?: string
  output: string
  sql?: string
  note?: string
}

type Parameters = string | { input: string; operation: string }

function example(kind: CodeExample['kind']) {
  return (
    cs: string,
    parameters: Parameters,
    output: string,
    sql?: string,
    note?: string,
  ): CodeExample => ({
    kind,
    cs,
    ...(typeof parameters === 'string' ? { input: parameters } : parameters),
    output,
    sql,
    note,
  })
}

export const direct = example('direct')
export const implementation = example('implementation')
export const analogy = example('analogy')

// Варианты относятся к той же записи, но могут иметь свои типы и условия.
type Extra = {
  also?: string
  sources?: Source[]
} & ((CodeExample & { variants?: CodeExample[] }) | { cs?: never; sql?: string; variants?: never })

export type Entry = [symbol: string, reading: string, meaning: string, extra?: Extra]

export type Group = { slug: string; title: string; sources: Source[]; rows: Entry[] }
