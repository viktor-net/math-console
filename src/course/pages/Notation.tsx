import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { TableHead, TableColumn, TableBody } from '@reon-iam/ui-kit/DataTable/TableParts'
import { useEffect, useRef, useState } from 'react'
import { Analogy, Example, PageHeader, Section } from '../components/Blocks'
import { M, MB, tex } from '../components/Tex'
import styles from './Notation.module.css'

/**
 * Строка словаря. Две формы записи одного обозначения (разные буквы, ГОСТ/ISO)
 * разделяем вертикальной чертой прямо в строке: `A \mid B`.
 *
 * `cs` — аналог в C# (методы LINQ, без синтаксиса запросов), `sql` — аналог в SQL.
 * Это две независимые .NET-записи: у каждой свой фон, они идут друг под другом
 * в одной колонке «.NET · SQL».
 */
type Row = [symbol: string, read: string, meaning: string, cs?: string, sql?: string]

const groups: { title: string; rows: Row[] }[] = [
  {
    title: 'Логика и кванторы',
    rows: [
      [tex`\forall x`, 'для любого x', 'утверждение верно для всех x', 'xs.All(x => …)'],
      [tex`\exists x`, 'существует x', 'найдётся хотя бы один x', 'xs.Any(x => …)', 'EXISTS (…)'],
      [tex`\exists!\,x`, 'существует ровно один', 'ровно один такой x', 'xs.Count(p) == 1'],
      [tex`A \Rightarrow B`, 'из A следует B', 'если A истинно, то и B истинно', '!a || b'],
      [
        tex`A \Leftrightarrow B`,
        'A тогда и только тогда, когда B',
        'равносильность',
        'a == b  (для bool)',
      ],
      [tex`\wedge,\ \vee,\ \neg`, 'и, или, не', 'логические связки', '&&, ||, !', 'AND, OR, NOT'],
      [tex`\overset{def}{=},\ :=`, 'по определению равно', 'вводим новое обозначение', 'var x = …;'],
    ],
  },
  {
    title: 'Множества',
    rows: [
      [tex`x \in A`, 'икс принадлежит A', 'x — элемент A', 'A.Contains(x)', 'x IN (SELECT …)'],
      [tex`A \subset B`, 'A подмножество B', 'каждый элемент A лежит в B', '!A.Except(B).Any()'],
      [tex`A \cup B`, 'A объединение B', 'в A или в B', 'A.Union(B)', 'UNION'],
      [tex`A \cap B`, 'A пересечение B', 'и в A, и в B', 'A.Intersect(B)', 'INTERSECT'],
      [tex`A \setminus B`, 'A минус B', 'в A, но не в B', 'A.Except(B)', 'EXCEPT'],
      [tex`\overline{A}`, 'A с чертой', 'всё из универсума U, кроме A', 'U.Except(A)'],
      [tex`\varnothing`, 'пустое множество', 'нет ни одного элемента', 'Enumerable.Empty<T>()'],
      [
        tex`\{x \mid P(x)\}`,
        'множество икс таких, что P от икс',
        'задание множества условием',
        'U.Where(x => P(x))',
        'WHERE',
      ],
      [
        tex`A \times B`,
        'A на B',
        'все пары (a, b)',
        'A.SelectMany(a => B, (a, b) => (a, b))',
        'CROSS JOIN',
      ],
      [tex`2^A,\ P(A)`, 'булеан A', 'множество всех подмножеств A (их 2ⁿ)'],
    ],
  },
  {
    title: 'Числа, индексы, суммы',
    rows: [
      [
        tex`\mathbb{N},\ \mathbb{Z},\ \mathbb{Q},\ \mathbb{R},\ \mathbb{C}`,
        'эн, зэ, ку, эр, цэ',
        'натуральные, целые, рациональные, вещественные, комплексные',
        'uint, int, —, double, Complex',
      ],
      [tex`\mathbb{R}^n`, 'эр эн', 'векторы из n вещественных чисел', 'double[n]'],
      [tex`i=\overline{1,n}`, 'и от 1 до эн', 'индекс пробегает 1…n', 'for (i = 1; i <= n; i++)'],
      [tex`\sum_{i=1}^{n} a_i`, 'сумма а-и', 'сложить все a_i', 'a.Sum()', 'SUM(a)'],
      [
        tex`\prod_{i=1}^{n} a_i`,
        'произведение а-и',
        'перемножить все a_i',
        'a.Aggregate(1.0, (p, x) => p * x)',
      ],
      [tex`\max_{t\in[a,b]} f(t)`, 'максимум эф', 'наибольшее значение', 'ts.Max(f)', 'MAX(f)'],
      [
        tex`\sup,\ \inf`,
        'супремум, инфимум',
        'точная верхняя/нижняя грань (может не достигаться)',
        'xs.Max()  и  xs.Min()  (для конечных множеств)',
      ],
      [
        tex`[a,b],\ (a,b)`,
        'отрезок, интервал',
        'с концами / без концов',
        'a <= x && x <= b',
        'BETWEEN a AND b',
      ],
      [
        tex`n!,\ C_n^k`,
        'эн факториал, цэ из эн по ка',
        'C = n!/(k!(n−k)!)',
        'Enumerable.Range(1, n).Aggregate(1, (a, b) => a * b)',
      ],
    ],
  },
  {
    title: 'Анализ и УрЧП',
    rows: [
      [
        tex`\lim_{n\to\infty} x_n`,
        'предел икс-эн',
        'к чему стремится последовательность',
        'итерации до сходимости',
      ],
      [tex`f'(x),\ \frac{df}{dx}`, 'эф штрих, дэ-эф по дэ-икс', 'скорость изменения', '(f(x+h)−f(x))/h'],
      [
        tex`\frac{\partial u}{\partial t},\ u_t`,
        'дэ-у по дэ-тэ, у-тэ',
        'остальные переменные заморожены',
        '',
      ],
      [
        tex`\frac{\partial^2 u}{\partial x^2},\ u_{xx}`,
        'дэ два у по дэ-икс квадрат',
        'кривизна профиля',
        '(u[i+1]−2u[i]+u[i−1])/h²',
      ],
      [
        tex`\int_a^b f(t)\,dt`,
        'интеграл от а до бэ эф от тэ дэ-тэ',
        '«непрерывная сумма»',
        'Σ f(tᵢ)·Δt',
      ],
      [tex`\nabla u = \operatorname{grad} u`, 'набла у, градиент у', 'вектор частных производных', ''],
      [tex`\operatorname{div} \vec F`, 'дивергенция эф-вектор', 'плотность «источников» потока', ''],
      [tex`\Delta u = \nabla^2 u`, 'лапласиан у', 'u_xx + u_yy + u_zz', ''],
      [tex`C^k[a,b]`, 'цэ-ка на отрезке', 'функции, k раз непрерывно дифференцируемые', ''],
    ],
  },
  {
    title: 'Функциональный анализ',
    rows: [
      [tex`\rho(x,y)`, 'ро от икс, игрек', 'расстояние (метрика)', 'Distance(x, y)'],
      [tex`\|x\|`, 'норма икс', '«длина» элемента', 'Math.Sqrt(x.Sum(v => v * v))'],
      [
        tex`(x,y),\ \langle x,y\rangle`,
        'икс с игреком',
        'скалярное произведение',
        'x.Zip(y, (a,b)=>a*b).Sum()',
      ],
      [tex`C[a,b]`, 'цэ на отрезке', 'непрерывные функции, норма max|x(t)|', ''],
      [tex`l_2,\ L_2`, 'эль-два', 'последовательности / функции с конечной суммой квадратов', ''],
      [
        tex`A: X \to Y`,
        'A действует из икс в игрек',
        'оператор (функция между пространствами)',
        'Func<X, Y>',
      ],
      [
        tex`\operatorname{Ker} A`,
        'ядро оператора A',
        'всё, что A переводит в 0',
        'X.Where(x => A(x) == 0)',
      ],
      [tex`\operatorname{Im} A`, 'образ оператора A', 'все значения A(x)', 'X.Select(A).Distinct()'],
      [tex`\sigma(A)`, 'спектр оператора A', 'собственные (спектральные) значения', ''],
    ],
  },
  {
    title: 'Вероятность и статистика',
    rows: [
      [tex`P(A)`, 'вероятность A', 'число от 0 до 1', '', 'AVG(CASE WHEN A THEN 1 ELSE 0 END)'],
      [
        tex`P(A \mid B),\ P(A/B)`,
        'вероятность A при условии B',
        'считаем только среди исходов, где B уже произошло. Обе записи — одно и то же: P(A|B) — общая форма, P(A/B) — компактная',
        '',
        'WHERE B → AVG(A)',
      ],
      [
        tex`M(X),\ E X,\ \mu`,
        'матожидание X, мю',
        'взвешенное среднее значений',
        'xs.Sum(x => x * p(x))',
        'AVG(x)',
      ],
      [
        tex`D(X),\ \sigma^2`,
        'дисперсия X, сигма в квадрате',
        'средний квадрат отклонения от среднего',
        '',
        'VAR_POP(x)',
      ],
      [tex`\sigma(X)`, 'сигма от X, СКО', 'корень из дисперсии', '', 'STDDEV_POP(x)'],
      [
        tex`\bar x,\ s^2`,
        'икс с чертой, эс в квадрате',
        'оценки μ и σ² по выборке',
        '',
        'AVG(x), VAR_SAMP(x)',
      ],
      [tex`F(x)`, 'функция распределения', 'P(X < x)', 'накопленная сумма'],
      [tex`f(x),\ p(x)`, 'плотность', 'производная функции распределения', 'гистограмма при Δx → 0'],
      [tex`\Phi(x)`, 'фи от икс', 'табличный интеграл нормального закона (от 0 до x)', ''],
      [tex`N(m,\sigma)`, 'нормальный закон, эм и сигма', 'колокол с центром m и шириной σ', ''],
      [
        tex`H_0,\ H_1,\ \alpha`,
        'аш нулевое, аш первое, альфа',
        'нулевая гипотеза, альтернативная гипотеза, уровень значимости',
        '',
        '',
      ],
    ],
  },
  {
    title: 'Линейная алгебра',
    rows: [
      [tex`A^T`, 'A транспонированная', 'строки ↔ столбцы', 'A.Transpose()  // MathNet'],
      [tex`A^{-1}`, 'A обратная', 'A·A⁻¹ = E', 'A.Inverse()  // MathNet'],
      [
        tex`E,\ I`,
        'единичная матрица (е или и)',
        'единицы на диагонали',
        'Matrix<double>.Build.DenseIdentity(n)',
      ],
      [tex`\det A`, 'определитель A', '≠ 0 ⇔ система имеет единственное решение', 'A.Determinant()'],
      [tex`\vartheta,\ \theta`, 'нулевой вектор (тета)', '(0, …, 0)ᵀ', 'Vector<double>.Build.Dense(n)'],
      [tex`\lambda`, 'лямбда', 'собственное значение: Ax = λx', 'A.Evd().EigenValues  // MathNet'],
      [
        tex`\operatorname{cond}(A)`,
        'число обусловленности A',
        '‖A‖·‖A⁻¹‖ — чувствительность к ошибкам',
        'A.ConditionNumber()',
      ],
      [
        tex`x^{(k)}`,
        'икс на ка-й итерации',
        'верхний индекс в скобках — номер шага, не степень!',
        'x[k]',
      ],
    ],
  },
  {
    title: 'Приближение функций',
    rows: [
      ['P_n(x)', 'пэ эн от икс', 'многочлен степени не выше n, например многочлен Тейлора'],
      ['R_n(x)', 'эр эн от икс', 'остаток разложения, разность функции и её приближения', 'f(x) - P(x)'],
      ['a_k, b_k', 'а ка и бэ ка', 'коэффициенты косинусов и синусов в ряде Фурье'],
      [
        'f[x_0,\\ldots,x_k]',
        'разделённая разность порядка ка',
        'коэффициент при произведении k множителей в форме Ньютона',
      ],
      ['\\ell_i(x)', 'эль итое от икс', 'базис Лагранжа, равен 1 в узле i и 0 в остальных узлах'],
      [
        '\\sum_i r_i^2',
        'сумма квадратов невязок',
        'критерий метода наименьших квадратов (МНК)',
        'r.Sum(x => x*x)',
        'SUM(r*r)',
      ],
    ],
  },
  {
    title: 'Корни и точность',
    rows: [
      [
        '[a,b]',
        'отрезок от а до бэ',
        'для непрерывной функции смена знака на концах гарантирует корень внутри',
      ],
      [
        '\\varepsilon',
        'эпсилон',
        'требуемая точность. Для бисекции контролируют половину длины отрезка',
        '(b-a)/2 <= eps',
      ],
      [
        '|f(x_k)|',
        'модуль эф от икс ка',
        'невязка приближённого корня, обычно отличается от ошибки по аргументу',
        'Math.Abs(f(x))',
        'ABS(fx)',
      ],
      ['\\varphi(x)', 'фи от икс', 'итерационная функция для уравнения x = φ(x)', 'x = phi(x)'],
      [
        'q',
        'ку',
        'коэффициент сжатия, для гарантии сходимости итераций на инвариантном отрезке нужен q < 1',
      ],
    ],
  },
  {
    title: 'Оптимизация',
    rows: [
      [
        '\\arg\\min_{x\\in D}f(x)',
        'аргминимум эф на дэ',
        'множество точек, где достигается наименьшее значение функции',
      ],
      [
        '\\min_{x\\in D}f(x)',
        'минимум эф на дэ',
        'само наименьшее значение функции на допустимом множестве D',
        'xs.Min(f)',
        'MIN(value)',
      ],
      [
        '\\nabla f(x)',
        'градиент эф в точке икс',
        'вектор частных производных. При ненулевом градиенте его направление даёт самый быстрый рост',
      ],
      ['H_f=\\nabla^2 f', 'гессиан эф', 'матрица вторых частных производных, описывает кривизну'],
      [
        '\\alpha_k',
        'альфа ка',
        'длина шага при единичном направлении, в общем случае множитель направления',
      ],
      ['\\mathcal L(x,\\lambda)', 'функция Лагранжа', 'объединяет цель и ограничения с множителями λ'],
      [
        'g_i(x)\\le 0',
        'жэ итое от икс не больше нуля',
        'ограничение неравенства. При равенстве нулю оно активно',
      ],
      [
        '\\lambda_i g_i(x)=0',
        'условие дополняющей нежёсткости',
        'в условиях Каруша — Куна — Таккера множитель неактивного ограничения равен нулю',
      ],
    ],
  },
  {
    title: 'Популяции и динамика',
    rows: [
      ['N_t', 'эн с индексом тэ', 'численность в поколении t', 'population[t]'],
      [
        'N_*=F(N_*)',
        'эн со звёздочкой — неподвижная точка',
        'равновесие дискретной модели. При модуле производной F меньше единицы оно локально устойчиво',
      ],
      ['\\dot N', 'эн с точкой', 'производная численности по времени'],
      ['J_{ij}', 'элемент якобиана', 'производная i-й компоненты векторной функции по j-й переменной'],
      ['h', 'аш', 'длина шага интегрирования по времени в методе Рунге — Кутты', 't += h'],
      ['T', 'период тэ', 'время одного полного цикла в модели хищника и жертвы'],
    ],
  },
  {
    title: 'Экономика и случайные процессы',
    rows: [
      ['U(x,y)', 'у от икс и игрек', 'полезность набора двух благ'],
      ['\\Pi(q)', 'пи от ку', 'прибыль при объёме q, разность выручки и затрат', 'price*q - cost(q)'],
      [
        'p_{ij}',
        'пэ и жэ',
        'условная вероятность перехода из состояния i в состояние j за один шаг',
        'P[i,j]',
      ],
      [
        '\\pi_t',
        'пи с индексом тэ',
        'строка вероятностей состояний в момент t. Для цепи Маркова сумма равна единице',
        'pi.Sum()',
        'SUM(probability)',
      ],
      ['\\pi P=\\pi', 'пи на пэ равно пи', 'стационарное распределение не меняется за шаг цепи Маркова'],
    ],
  },
  {
    title: 'Вычислительный эксперимент',
    rows: [
      [
        'O(h^p)',
        'о большое от аш в степени пэ',
        'при малых h модуль ошибки ограничен постоянной, умноженной на h в степени p',
      ],
      [
        '\\Delta t,\\Delta x',
        'дельта тэ и дельта икс',
        'шаги по времени и по пространству в разностной схеме',
      ],
      ['\\rho(B)', 'спектральный радиус бэ', 'наибольший модуль собственного значения матрицы B'],
      [
        '\\mathrm{CRS},\\mathrm{CCS}',
        'си ар эс и си си эс',
        'сжатое хранение разреженной матрицы по строкам или столбцам',
      ],
      [
        '\\mathrm{MPI}',
        'эм пи ай',
        'обмен сообщениями между процессами, в том числе при распределённой памяти',
      ],
    ],
  },
]

/**
 * Явная линейная запись знака: `A cup B`. KaTeX отрисует её как обычную
 * формулу (в матричном окружении) — получается A ∪ B без «двойного» наклона.
 */
const lin = (t: string) => tex`\begin{matrix}${t}\end{matrix}`

/**
 * Подсветка пересечения строки и столбца. Чистым CSS это не выразить: нужно
 * одновременно знать и строку, и колонку наведённой ячейки. Ставим data-атрибуты
 * на строки и ячейки, а роль «наведено» раздаёт этот эффект.
 */
function useCellHover(filter: string) {
  useEffect(() => {
    const tables = Array.from(document.querySelectorAll<HTMLTableElement>(`.${styles.table}`))

    const clear = (t: HTMLTableElement) => {
      t.querySelectorAll('[data-hov]').forEach((el) => el.removeAttribute('data-hov'))
    }

    const onMove = (ev: Event) => {
      const cell = (ev.target as HTMLElement).closest<HTMLTableCellElement>('td, th')
      const table = cell?.closest<HTMLTableElement>('table')
      if (!cell || !table) return
      clear(table)
      const row = cell.parentElement as HTMLTableRowElement
      row.querySelectorAll('td, th').forEach((c) => c.setAttribute('data-hov', 'row'))
      const col = Array.from(cell.parentElement!.children).indexOf(cell)
      table.querySelectorAll('tbody tr, thead tr').forEach((r) => {
        const c = r.children[col] as HTMLElement | undefined
        if (c) c.setAttribute('data-hov', c.getAttribute('data-hov') === 'row' ? 'cross' : 'col')
      })
    }

    const onLeave = () => tables.forEach(clear)
    tables.forEach((t) => {
      t.addEventListener('mousemove', onMove)
      t.addEventListener('mouseleave', onLeave)
    })
    return () => {
      tables.forEach((t) => {
        t.removeEventListener('mousemove', onMove)
        t.removeEventListener('mouseleave', onLeave)
        clear(t)
      })
    }
  }, [filter])
}

/**
 * Бейдж кода в колонке «.NET · SQL».
 *
 * Запись должна занимать одну строку. Если она не влезает в ширину ячейки,
 * уменьшаем кегль — плавно, пропорционально превышению, но не ниже предела
 * (иначе код станет нечитаемым). Перенос строки остаётся крайней мерой.
 */
function CodeFit({ lang, children }: { lang: 'cs' | 'sql'; children: string }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      // Сбрасываем кегль к исходному и меряем заново.
      el.style.fontSize = ''
      const avail = el.parentElement ? el.parentElement.clientWidth : 0
      if (!avail) return
      // Ширина «как есть»: scrollWidth не переносит текст при nowrap-замере.
      const prevWhite = el.style.whiteSpace
      el.style.whiteSpace = 'nowrap'
      const need = el.scrollWidth
      el.style.whiteSpace = prevWhite
      if (need <= avail) return
      const base = parseFloat(getComputedStyle(el).fontSize) || 12.8
      const min = 9
      const next = Math.max(min, Math.floor(base * (avail / need) * 10) / 10)
      el.style.fontSize = next + 'px'
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (ref.current?.parentElement) ro.observe(ref.current.parentElement)
    window.addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [children])

  return (
    <code ref={ref} className={lang === 'cs' ? styles.cs : styles.sql} data-lang={lang}>
      {children}
    </code>
  )
}

export default function Notation() {
  const [query, search] = useState('')
  const [topic, select] = useState('')
  useCellHover(query + ':' + topic)
  const aliases: Record<string, string> = {
    '∇': 'nabla',
    λ: 'lambda',
    π: 'pi',
    ε: 'varepsilon',
    φ: 'varphi',
    α: 'alpha',
    δ: 'delta',
    ρ: 'rho',
    '∫': 'int',
    '∑': 'sum',
    '∀': 'forall',
    '∃': 'exists',
    '∈': 'in',
    '∩': 'cap',
    '∪': 'cup',
    '∅': 'varnothing',
    '∞': 'infty',
    '≤': 'le',
    '≥': 'ge',
    '√': 'sqrt',
    '∂': 'partial',
    σ: 'sigma',
    μ: 'mu',
  }
  const normalize = (text: string) =>
    text
      .toLowerCase()
      .replaceAll('ё', 'е')
      .replace(/[∇λπεφαδρ∫∑∀∃∈∩∪∅∞≤≥√∂σμ]/gu, (x) => '\\' + aliases[x])
  const words = normalize(query).trim().split(/\s+/)
  const filtered = groups
    .filter((g) => !topic || g.title === topic)
    .map((g) => ({
      ...g,
      rows: g.rows.filter((row) => {
        const term = normalize([g.title, ...row].join(' '))
        return words.every((w) => term.includes(w))
      }),
    }))
    .filter((g) => g.rows.length)
  const count = filtered.reduce((sum, g) => sum + g.rows.length, 0)
  const filtering = !!(query.trim() || topic)

  return (
    <>
      <PageHeader
        kicker="Приложение"
        title="Словарь нотации"
        lead="Как читаются формулы, что означают символы и как записать знакомые операции в .NET и SQL."
      />

      <div className={styles.filters}>
        <SearchField
          label="Поиск по словарю"
          placeholder="Символ, название или смысл"
          shortPlaceholder="Поиск обозначения"
          query={query}
          onQuery={search}
          count={count}
          showCount={!!query.trim()}
          inlineCount
          fluid
        />
        <SingleChoiceFilter
          groupLabel="Раздел словаря"
          label={topic || 'Все разделы'}
          triggerLabel={'Раздел словаря — ' + (topic || 'Все разделы')}
          value={topic}
          align="end"
          options={[
            { key: '', label: 'Все разделы' },
            ...groups.map(({ title }) => ({ key: title, label: title })),
          ]}
          onChange={select}
        />
      </div>
      {!count && <p role="status">Ничего не найдено. Проверьте запрос или выберите другой раздел.</p>}
      {!filtering && (
        <>
          <Section title="Как читать запись">
            <p>
              Столбец «Запись» иногда содержит два варианта одного и того же обозначения (разные традиции
              и редакции стандарта). Мы разделяем их вертикальной чертой:
            </p>
            <table>
              <thead>
                <tr>
                  <th>Запись</th>
                  <th>Произносится</th>
                  <th>Смысл</th>
                  <th>.NET · SQL</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={styles.sym}>
                    <>
                      <M>{lin('A \\cup B')}</M> | <M>{lin('A + B')}</M>
                    </>
                  </td>
                  <td className={styles.read}>«A объединение B»</td>
                  <td className={styles.dim}>в A или в B</td>
                  <td className={styles.net}>
                    <div className={styles.netList}>
                      <code className={styles.cs}>A.Union(B)</code>
                      <code className={styles.sql}>UNION</code>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
            <p>
              Вертикальная черта разделяет только саму форму записи. Чтение, смысл и конструкции в .NET и
              SQL у обоих вариантов одни и те же, поэтому они собраны в одну строку и напечатаны один
              раз.
            </p>
            <p>
              Произношение дано в кавычках и набрано светлее — это подсказка, как знак звучит на лекции,
              а не часть определения. В колонке <b>.NET · SQL</b> записи идут друг под другом: верхняя —
              конструкция C#, нижняя — её аналог в SQL.
            </p>
          </Section>

          <Section title="Как произносить формулу">
            <p>Возьмём определение подмножества из лекции 1:</p>
            <MB>{tex`A \subset B \;\overset{def}{\Longleftrightarrow}\; \forall x\,\bigl(x \in A \Rightarrow x \in B\bigr)`}</MB>
            <ol>
              <li>
                <M>{tex`A \subset B`}</M> — «A является подмножеством B». Это то, что мы определяем.
              </li>
              <li>
                <M>{tex`\overset{def}{\Longleftrightarrow}`}</M> — «по определению равносильно». Слева
                новое понятие, справа его смысл.
              </li>
              <li>
                <M>{tex`\forall x`}</M> — «для любого объекта x».
              </li>
              <li>
                <M>{tex`(x\in A \Rightarrow x\in B)`}</M> — «если x лежит в A, то x лежит и в B».
              </li>
            </ol>
            <Analogy
              csharp={`// A ⊂ B  ⇔  ∀x (x ∈ A ⇒ x ∈ B)
bool IsSubset<T>(IEnumerable<T> A, ISet<T> B) =>
    A.All(x => B.Contains(x));      // ∀x∈A: x∈B

// или: «нет элементов A вне B»
bool IsSubset2<T>(IEnumerable<T> A, IEnumerable<T> B) =>
    !A.Except(B).Any();`}
              sql={`-- A ⊂ B  ⇔  в A нет строк, которых нет в B
SELECT NOT EXISTS (
    SELECT x FROM a
    EXCEPT
    SELECT x FROM b
) AS a_is_subset_of_b;`}
            />
            <Example title="∀ и ∃ меняются местами при отрицании">
              <MB>{tex`\neg\bigl(\forall x\ P(x)\bigr) \iff \exists x\ \neg P(x)`}</MB>
              <p>
                «Не все студенты сдали» = «существует студент, который не сдал». В коде:{' '}
                <code>!xs.All(p) == xs.Any(x =&gt; !p(x))</code>. Так строятся контрпримеры: чтобы
                опровергнуть «норма ли это?», достаточно <i>одного</i> элемента, на котором аксиома
                нарушена.
              </p>
            </Example>
          </Section>

          <Section title="Сокращения курса">
            <p>
              В лекциях и заданиях встречаются сокращённые названия разделов. Они обозначают не знаки, а
              целые классы задач, поэтому в таблицы обозначений не попадают и собраны здесь.
            </p>
            <div className={styles.tableWrap}>
              <table className={`${styles.table} ${styles.tableAbbr}`}>
                <colgroup>
                  <col className={styles.colAbbr} />
                  <col className={styles.colAbbrName} />
                  <col className={styles.colAbbrWhat} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Сокращение</th>
                    <th>Полное название</th>
                    <th>Что означает</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={styles.sym}>ОДУ</td>
                    <td>обыкновенное дифференциальное уравнение</td>
                    <td className={styles.dim}>
                      неизвестная функция зависит от <i>одной</i> переменной; в уравнение входят её
                      обычные производные. Пример: <M>{lin("y' = f(x, y)")}</M>
                    </td>
                  </tr>
                  <tr>
                    <td className={styles.sym}>УрЧП</td>
                    <td>уравнение в частных производных</td>
                    <td className={styles.dim}>
                      неизвестная функция зависит от <i>нескольких</i> переменных; входят частные
                      производные по ним. Пример: <M>{lin('u_t = 2u_{xx}')}</M>
                    </td>
                  </tr>
                  <tr>
                    <td className={styles.sym}>СЛАУ · СЛУ</td>
                    <td>система линейных алгебраических уравнений</td>
                    <td className={styles.dim}>
                      набор уравнений вида <M>{lin('Ax = b')}</M>, где неизвестных много. Численная
                      модель почти всегда приводит к такой системе
                    </td>
                  </tr>
                  <tr>
                    <td className={styles.sym}>МНК</td>
                    <td>метод наименьших квадратов</td>
                    <td className={styles.dim}>
                      приближение, при котором сумма квадратов невязок минимальна: кривая не обязана
                      проходить через точки, важно лишь суммарное отклонение
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p>
              Ключевое различие — <b>от чего зависит неизвестная функция</b>. У ОДУ аргумент один (чаще
              всего время или координата), у УрЧП — несколько (например, координата и время сразу).
              Отсюда и разные производные: у ОДУ обычная <M>{lin("y'")}</M>, у УрЧП частная{' '}
              <M>{lin('u_t')}</M> — её считают по одной переменной, а остальные в этот момент считаются
              постоянными.
            </p>
            <p>
              Замысел в том, что это не независимые темы, а <b>один путь решения задачи</b>. Реальный
              процесс обычно описывается УрЧП. Чтобы решить его на компьютере, область разбивают на сетку
              — и тогда производные заменяются разностями, а УрЧП превращается в большую СЛАУ. Решив её,
              получают численное решение. ОДУ в этой цепочке — либо более простая модель, либо шаг
              упрощения: подстановка иногда сводит УрЧП к ОДУ, которое решается уже известными методами.
            </p>
            <p>
              МНК стоит немного в стороне: это способ <i>подгонки</i> приближения по экспериментальным
              данным. Он тоже сводится к СЛАУ, но не через дискретизацию уравнения, а через условие
              минимума отклонения.
            </p>

            <Example title="Различие на одном примере">
              <p>
                Уравнение теплопроводности <M>{lin('u_t = 2u_{xx}')}</M> — это УрЧП: температура{' '}
                <M>{lin('u(x, t)')}</M> зависит и от координаты, и от времени. Если искать автомодельное
                решение и подставить его в уравнение, зависимость от одной из переменных исчезает —
                остаётся ОДУ, которое можно решить аналитически или проинтегрировать численно, как в
                лекции 11.
              </p>
            </Example>
          </Section>
        </>
      )}
      {filtered.map((g) => (
        <Section key={g.title} title={g.title}>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <colgroup>
                <col className={styles.colSym} />
                <col />
                <col />
                <col />
              </colgroup>
              <TableHead>
                {['Запись', 'Произносится', 'Смысл', '.NET · SQL'].map((h) => (
                  <TableColumn key={h}>{h}</TableColumn>
                ))}
              </TableHead>
              <TableBody>
                {g.rows.map(([s, r, m, cs, sql]) => (
                  <tr key={s}>
                    <td className={styles.sym}>
                      <M>{s}</M>
                    </td>
                    <td className={styles.read}>«{r}»</td>
                    <td className={styles.dim}>{m}</td>
                    <td className={styles.net}>
                      <div className={styles.netList}>
                        {!cs && !sql && <span aria-label="Вычисляется по формуле">—</span>}
                        {cs && <CodeFit lang="cs">{cs}</CodeFit>}
                        {sql && <CodeFit lang="sql">{sql}</CodeFit>}
                      </div>
                    </td>
                  </tr>
                ))}
              </TableBody>
            </table>
          </div>
        </Section>
      ))}
    </>
  )
}
