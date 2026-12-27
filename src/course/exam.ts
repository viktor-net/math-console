import { chapterForTopic } from './reviews.ts'

// У пункта есть либо разбор в главе, либо самостоятельный разбор, либо описание пробела.
type Topic = { id: string; text: string; note?: string } & (
  | { lesson: number; review?: never; gap?: never }
  | { lesson?: never; review: string; gap?: never }
  | { lesson?: never; review?: never; gap: string }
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
            text: 'Случайные величины, математическое ожидание и дисперсия',
            lesson: 3,
          },
          {
            id: '1j',
            text: 'Корреляционная функция случайного процесса',
            review: 'correlation',
            note: 'В плане лекции 3 корреляционная функция названа. Формула и пример связи между измерениями в два момента времени приведены в главе «Случайные процессы и оценки».',
          },
          { id: '1i', text: 'Оценка параметров по выборке и проверка гипотез', lesson: 4 },
          {
            id: '1k',
            text: 'Метод моментов и метод максимального правдоподобия',
            review: 'estimation',
            note: 'В лекции 4 приведены оценки среднего и дисперсии по выборке. Общие методы получения оценок разобраны отдельно по программе экзамена.',
          },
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
          {
            id: '2b',
            text: 'Метод Холецкого',
            review: 'cholesky',
            note: 'В лекции 5 разобраны метод Гаусса, LU-разложение и прогонка. Метод Холецкого указан в программе экзамена, но в лекции и задании 5 его нет.',
          },
          { id: '2c', text: 'Итерационные методы для СЛАУ', lesson: 5 },
        ],
      },
      {
        title: 'Приближение функций и интегрирование',
        topics: [
          { id: '2f', text: 'Интерполяция по Лагранжу и Ньютону', lesson: 6 },
          {
            id: '2s',
            text: 'Кубические интерполяционные сплайны',
            review: 'splines',
            note: 'В лекции и задании 6 есть многочлены Лагранжа и Ньютона. Программа экзамена также включает сплайны. В главе «Численный анализ» объяснено, как согласуют соседние части сплайна.',
          },
          { id: '2g', text: 'Метод наименьших квадратов', lesson: 6 },
          { id: '2m', text: 'Численное дифференцирование', review: 'differentiation' },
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
          {
            id: '2i',
            text: 'Эйлер, Рунге–Кутта, Адамс и жёсткие ОДУ',
            review: 'ode',
            note: 'В работе 11 преподаватель задал модели популяций. Метод Рунге — Кутты для расчёта выбрали мы. Методы решения ОДУ сопоставлены в главе «ОДУ и разностные схемы».',
          },
          { id: '2j', text: 'Разностные схемы, признак фон Неймана и теорема Лакса', review: 'schemes' },
        ],
      },
      {
        title: 'Оптимизация',
        topics: [
          { id: '2n', text: 'Одномерный поиск', lesson: 8 },
          { id: '2p', text: 'Градиентный спуск, выбор длины шага и метод Ньютона', lesson: 9 },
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
          {
            id: '3b',
            text: 'Законы сохранения массы и энергии, определяющие уравнения',
            review: 'conservation',
          },
          {
            id: '3h',
            text: 'Закон сохранения импульса в механике сплошных сред',
            gap: 'В главе «Построение моделей» разобраны балансы массы и энергии. Вывод уравнения движения из баланса импульса пока отсутствует.',
          },
          {
            id: '3i',
            text: 'Законы сохранения в электродинамике',
            gap: 'В разделе 3 программы отдельно названа электродинамика. В главе «Построение моделей» пока нет примера применения законов сохранения к электромагнитному полю.',
          },
          { id: '3c', text: 'Иерархия моделей, линеаризация', review: 'hierarchy' },
          { id: '3d', text: 'Обратные задачи, идентификация', review: 'inverse' },
        ],
      },
      {
        title: 'Подобие и нелинейная динамика',
        topics: [
          { id: '3e', text: 'Анализ размерностей, π-теорема', review: 'similarity' },
          { id: '3g', text: 'Режимы с обострением и диссипативные структуры', review: 'blowup' },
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
          { id: '4a', text: 'Модульность, ООП, компонентный подход', review: 'components' },
          { id: '4b', text: 'C++, Fortran, Python и компилируемые библиотеки', review: 'libraries' },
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

export type Coverage = 'covered' | 'independent' | 'missing' | 'special'

function coverage(topic: Topic, section: number): Coverage {
  if (section === 4) return 'special'
  if (topic.lesson) return 'covered'
  return topic.review ? 'independent' : 'missing'
}

const program = exam.map((s) => ({
  ...s,
  blocks: s.blocks.map((b) => ({
    ...b,
    topics: b.topics.map((t) => ({ ...t, section: s.n, coverage: coverage(t, s.n) })),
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
            // Название самостоятельной главы можно искать целиком, не смешивая его с темами лекций.
            const review = t.review && chapterForTopic(t.review)
            const match =
              (review && normalize(review.title) === words.join(' ')) ||
              words.every((word) =>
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
