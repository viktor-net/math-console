// Ссылка ведёт в главу с теорией, решением и материалами либо в обзор экзамена.
export type Source = number | 'exam' | 'base'
export type Entry = [
  symbol: string,
  reading: string,
  meaning: string,
  // Для общих сокращений и многозначных знаков можно уточнить главы отдельной записи.
  extra?: { also?: string; cs?: string; sql?: string; sources?: Source[] },
]

export type Group = { title: string; sources: Source[]; rows: Entry[] }
