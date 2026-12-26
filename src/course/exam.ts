type Topic = { id: string; text: string } & (
  | { lesson: number; partial?: boolean; review?: never }
  | { lesson?: never; partial?: never; review: string }
)
type Block = { title: string; topics: Topic[] }
type ExamSection = { n: number; title: string; blocks: Block[] }

export const exam: ExamSection[] = [
  {
    n: 1,
    title: 'Математические основы моделирования',
    blocks: [
      {
        title: 'Функциональный анализ',
        topics: [
          { id: '1a', text: 'Метрические и нормированные пространства', lesson: 1 },
          { id: '1b', text: 'Евклидовы, банаховы, гильбертовы пространства', lesson: 1 },
          { id: '1c', text: 'Линейные операторы и функционалы', lesson: 1 },
          { id: '1d', text: 'Собственные значения и функции операторов', lesson: 1 },
        ],
      },
      {
        title: 'Дифференциальные уравнения и математическая физика',
        topics: [
          { id: '1e', text: 'Классификация УрЧП 2-го порядка', lesson: 2 },
          { id: '1f', text: 'Краевые и начально-краевые задачи', lesson: 2 },
        ],
      },
      {
        title: 'Теория вероятностей и статистика',
        topics: [
          {
            id: '1g',
            text: 'Случайные величины, M, D, корреляционная функция',
            lesson: 3,
          },
          { id: '1i', text: 'Оценка параметров, проверка гипотез', lesson: 4 },
          { id: '1h', text: 'Случайные процессы, марковские цепи', lesson: 12 },
        ],
      },
    ],
  },
  {
    n: 2,
    title: 'Численные методы',
    blocks: [
      {
        title: 'Линейная алгебра',
        topics: [
          { id: '2a', text: 'Метод Гаусса, LU-разложение', lesson: 5 },
          { id: '2b', text: 'Метод Холецкого', lesson: 5, partial: true },
          { id: '2c', text: 'Итерационные методы для СЛАУ', lesson: 5 },
        ],
      },
      {
        title: 'Приближение функций и интегрирование',
        topics: [
          { id: '2f', text: 'Интерполяция по Лагранжу и Ньютону, сплайны', lesson: 6, partial: true },
          { id: '2g', text: 'Метод наименьших квадратов', lesson: 6 },
          { id: '2m', text: 'Численное дифференцирование', review: 'quadrature' },
          { id: '2h', text: 'Квадратуры Ньютона–Котеса и Гаусса', review: 'quadrature' },
        ],
      },
      {
        title: 'Нелинейные уравнения',
        topics: [
          {
            id: '2d',
            text: 'Дихотомия, Ньютон, хорды и простая итерация',
            lesson: 7,
          },
          {
            id: '2e',
            text: 'Метод Ньютона и его модификации для нелинейных систем',
            review: 'newton',
          },
        ],
      },
      {
        title: 'Дифференциальные уравнения',
        topics: [
          { id: '2i', text: 'Эйлер, Рунге–Кутта, Адамс и жёсткие ОДУ', review: 'ode' },
          { id: '2j', text: 'Разностные схемы, признак фон Неймана и теорема Лакса', review: 'schemes' },
        ],
      },
      {
        title: 'Оптимизация',
        topics: [
          { id: '2n', text: 'Одномерный поиск и выбор длины шага', lesson: 8 },
          { id: '2p', text: 'Градиентный спуск и метод Ньютона', lesson: 9 },
          { id: '2q', text: 'Квазиньютоновские методы', review: 'optimization' },
          { id: '2k', text: 'Штрафные функции и множители Лагранжа', lesson: 10 },
        ],
      },
    ],
  },
  {
    n: 3,
    title: 'Математическое моделирование',
    blocks: [
      {
        title: 'Методология',
        topics: [
          { id: '3a', text: 'Математическая и компьютерная модели, этапы', lesson: 11 },
          { id: '3b', text: 'Законы сохранения и определяющие уравнения', review: 'conservation' },
          { id: '3c', text: 'Иерархия моделей, линеаризация', review: 'inverse' },
          { id: '3d', text: 'Обратные задачи, идентификация', review: 'inverse' },
        ],
      },
      {
        title: 'Подобие и нелинейная динамика',
        topics: [
          { id: '3e', text: 'Анализ размерностей, π-теорема', review: 'similarity' },
          { id: '3g', text: 'Режимы с обострением и диссипативные структуры', review: 'dynamics' },
          { id: '3f', text: 'Устойчивость по Ляпунову, бифуркации и хаос', review: 'dynamics' },
        ],
      },
    ],
  },
  {
    n: 4,
    title: 'Комплексы программ и вычислительный эксперимент',
    blocks: [
      {
        title: 'Архитектура и HPC',
        topics: [
          {
            id: '4g',
            text: 'Алгоритмизация и архитектура вычислительного эксперимента',
            review: 'architecture',
          },
          { id: '4a', text: 'Модульность, ООП, компонентный подход', review: 'architecture' },
          { id: '4b', text: 'C++, Fortran, Python и компилируемые библиотеки', review: 'architecture' },
          { id: '4c', text: 'OpenMP, MPI, CUDA и OpenCL', review: 'parallel' },
          { id: '4d', text: 'Big Data и разреженные матрицы CRS и CCS', review: 'sparse' },
        ],
      },
      {
        title: 'Тестирование',
        topics: [
          {
            id: '4e',
            text: 'Верификация по точному решению и валидация по эксперименту',
            review: 'verification',
          },
          { id: '4f', text: 'Погрешности, округление, устойчивость', review: 'errors' },
        ],
      },
    ],
  },
]

export type Coverage = 'covered' | 'partial' | 'review' | 'special'

function coverage(topic: Topic, section: number): Coverage {
  if (section === 4) return 'special'
  if (!topic.lesson) return 'review'
  return topic.partial ? 'partial' : 'covered'
}

const program = exam.map((s) => ({
  ...s,
  blocks: s.blocks.map((b) => ({
    ...b,
    topics: b.topics.map((t) => ({ ...t, coverage: coverage(t, s.n) })),
  })),
}))

export const topics = program.flatMap((s) => s.blocks.flatMap((b) => b.topics))
export type ExamTopic = (typeof topics)[number]
const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е')

export function selectTopics(
  chapters: { n: number; title: string; short: string }[],
  query: string,
  section = 0,
) {
  const words = normalize(query.trim())
    .replace(/(?:лекция|лекции|глава|работа|л)\s*№?\s*(\d+)/g, 'л$1')
    .split(/\s+/)
  let count = 0
  const sections = program
    .filter((s) => !section || section === s.n)
    .map((s) => ({
      ...s,
      blocks: s.blocks
        .map((b) => ({
          ...b,
          topics: b.topics.filter((t) => {
            const chapter = chapters.find((c) => c.n === t.lesson)
            const text = normalize([s.title, b.title, t.text, chapter?.short, chapter?.title].join(' '))
            const match = words.every((word) =>
              /^л?\d+$/.test(word) ? t.lesson === Number(word.replace('л', '')) : text.includes(word),
            )
            if (match) count++
            return match
          }),
        }))
        .filter((b) => b.topics.length),
    }))
    .filter((s) => s.blocks.length)
  return { sections, count }
}
