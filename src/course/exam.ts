type Topic = { id: string; text: string; lesson?: string; link?: string }
type Block = { title: string; topics: Topic[] }
type ExamSection = { n: number; title: string; color: string; note?: string; blocks: Block[] }

export const exam: ExamSection[] = [
  {
    n: 1,
    title: 'Математические основы моделирования',
    color: 'var(--s1)',
    blocks: [
      {
        title: 'Функциональный анализ',
        topics: [
          { id: '1a', text: 'Метрические и нормированные пространства', lesson: 'Л1', link: 'l1' },
          { id: '1b', text: 'Евклидовы, банаховы, гильбертовы пространства', lesson: 'Л1', link: 'l1' },
          { id: '1c', text: 'Линейные операторы и функционалы', lesson: 'Л1', link: 'l1' },
          { id: '1d', text: 'Собственные значения и функции операторов', lesson: 'Л1', link: 'l1' },
        ],
      },
      {
        title: 'Дифференциальные уравнения и математическая физика',
        topics: [
          { id: '1e', text: 'Классификация УрЧП 2-го порядка', lesson: 'Л2', link: 'l2' },
          { id: '1f', text: 'Краевые и начально-краевые задачи', lesson: 'Л2', link: 'l2' },
        ],
      },
      {
        title: 'Теория вероятностей и статистика',
        topics: [
          {
            id: '1g',
            text: 'Случайные величины: M, D, корреляционная функция',
            lesson: 'Л3',
            link: 'l3',
          },
          { id: '1h', text: 'Случайные процессы, марковские цепи', lesson: 'Л12', link: 'l12' },
          { id: '1i', text: 'Оценка параметров, проверка гипотез', lesson: 'Л4', link: 'l4' },
        ],
      },
    ],
  },
  {
    n: 2,
    title: 'Численные методы',
    color: 'var(--s2)',
    blocks: [
      {
        title: 'Линейная и нелинейная алгебра',
        topics: [
          { id: '2a', text: 'Метод Гаусса, LU-разложение', lesson: 'Л5', link: 'l5' },
          { id: '2b', text: 'Метод Холецкого', lesson: 'Л5+', link: 'l5' },
          { id: '2c', text: 'Итерационные методы для СЛАУ', lesson: 'Л5', link: 'l5' },
          {
            id: '2d',
            text: 'Нелинейные уравнения: дихотомия, Ньютон, хорды, простая итерация',
            lesson: 'Л7',
            link: 'l7',
          },
          {
            id: '2e',
            text: 'Метод Ньютона и модификации для систем нелинейных уравнений',
            link: 'exam',
          },
        ],
      },
      {
        title: 'Приближение функций и интегрирование',
        topics: [
          { id: '2f', text: 'Интерполяция: Лагранж, Ньютон, сплайны', lesson: 'Л6+', link: 'l6' },
          { id: '2g', text: 'Метод наименьших квадратов', lesson: 'Л6', link: 'l6' },
          { id: '2m', text: 'Численное дифференцирование', link: 'exam' },
          { id: '2h', text: 'Квадратуры Ньютона–Котеса и Гаусса', link: 'exam' },
        ],
      },
      {
        title: 'Дифференциальные уравнения',
        topics: [
          { id: '2i', text: 'Эйлер, Рунге–Кутта, Адамс и жёсткие ОДУ', link: 'exam' },
          { id: '2j', text: 'Разностные схемы, признак фон Неймана и теорема Лакса', link: 'exam' },
        ],
      },
      {
        title: 'Оптимизация',
        topics: [
          { id: '2n', text: 'Одномерный поиск и выбор длины шага', lesson: 'Л8', link: 'l8' },
          { id: '2p', text: 'Градиентный спуск и метод Ньютона', lesson: 'Л9', link: 'l9' },
          { id: '2q', text: 'Квазиньютоновские методы', link: 'exam' },
          { id: '2k', text: 'Штрафные функции и множители Лагранжа', lesson: 'Л10', link: 'l10' },
        ],
      },
    ],
  },
  {
    n: 3,
    title: 'Математическое моделирование',
    color: 'var(--s3)',
    blocks: [
      {
        title: 'Методология',
        topics: [
          { id: '3a', text: 'Математическая и компьютерная модель, этапы', lesson: 'Л11', link: 'l11' },
          { id: '3b', text: 'Законы сохранения → определяющие уравнения', link: 'exam' },
          { id: '3c', text: 'Иерархия моделей, линеаризация', link: 'exam' },
          { id: '3d', text: 'Обратные задачи, идентификация', link: 'exam' },
        ],
      },
      {
        title: 'Подобие и нелинейная динамика',
        topics: [
          { id: '3e', text: 'Анализ размерностей, π-теорема', link: 'exam' },
          { id: '3g', text: 'Режимы с обострением и диссипативные структуры', link: 'exam' },
          { id: '3f', text: 'Устойчивость по Ляпунову, бифуркации и хаос', link: 'exam' },
        ],
      },
    ],
  },
  {
    n: 4,
    title: 'Комплексы программ и вычислительный эксперимент',
    color: 'var(--s4)',
    // Раздел 4 — специальная часть кандидатского экзамена: лекций по нему не будет.
    note: 'Специальная часть. Для подготовки используйте обзор к экзамену.',
    blocks: [
      {
        title: 'Архитектура и HPC',
        topics: [
          { id: '4g', text: 'Алгоритмизация и архитектура вычислительного эксперимента', link: 'exam' },
          { id: '4a', text: 'Модульность, ООП, компонентный подход', link: 'exam' },
          { id: '4b', text: 'C++ · Fortran · Python · компилируемые библиотеки', link: 'exam' },
          { id: '4c', text: 'OpenMP, MPI, CUDA · OpenCL', link: 'exam' },
          { id: '4d', text: 'Big Data, разреженные матрицы CRS · CCS', link: 'exam' },
        ],
      },
      {
        title: 'Тестирование',
        topics: [
          {
            id: '4e',
            text: 'Верификация алгоритма на точном решении и валидация модели по эксперименту',
            link: 'exam',
          },
          { id: '4f', text: 'Погрешности, округление, устойчивость', link: 'exam' },
        ],
      },
    ],
  },
]

const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
export type Progress = Record<string, boolean>
export const topics = exam.flatMap((s) => s.blocks.flatMap((b) => b.topics))
export function selectTopics(done: Progress, query: string, filter: number) {
  const words = normalize(query.trim())
    .replace(/(?:лекция|лекции|глава|работа|л)\s*№?\s*(\d+)/g, 'л$1')
    .split(/\s+/)
  let found = 0,
    studied = 0
  const visible = exam
    .map((s) => ({
      ...s,
      blocks: s.blocks
        .map((b) => ({
          ...b,
          topics: b.topics.filter((t) => {
            const text = normalize([s.title, b.title, t.text, t.lesson].join(' '))
            const lesson = normalize(t.lesson?.replace('+', '') ?? '')
            if (
              !words.every((word) =>
                /^л?\d+$/.test(word)
                  ? lesson === 'л' + Number(word.replace('л', ''))
                  : text.includes(word),
              )
            )
              return false
            const checked = done[t.id] === true
            found++
            if (checked) studied++
            return filter === 0 || (filter === 1 ? !checked : checked)
          }),
        }))
        .filter((b) => b.topics.length),
    }))
    .filter((s) => s.blocks.length)
  return {
    visible,
    counts: [found, found - studied, studied],
    doneCount: topics.filter((t) => done[t.id] === true).length,
  }
}
