import { taylorStudy } from '../surface/methods.ts'
import { useMemo, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Shuffle } from 'lucide-react'
import {
  Card,
  LabSections,
  MethodTables,
  Choice,
  Stats,
  Tabs,
  Table,
  Steps,
  Note,
  Range,
  fmt,
  sci,
  vector,
} from '../Controls'
import { Plot, curve, palette, type Curve } from '../Plot'
import { bookMode } from '../print/bookMode'
import { range, type Point } from '../math/common.ts'
import { C, eliminate, iterate, spectrum, residual } from '../math/linear.ts'
import {
  original,
  taylor,
  fourier,
  functions,
  sineCoefficient,
  randomNodes,
  chebyshev,
  newton,
  lagrange,
  errors,
} from '../math/approx.ts'
import { branch, root, F } from '../math/roots.ts'
import { StudyFigure } from '../StudyFigure'
import { MethodGraph, MethodPanel, colors, type Mark, type Trace } from './MethodGraph'
import s from '../Layout.module.css'

function Gauss() {
  const [k, set] = useState(0)
  const { stages, x } = eliminate()
  return (
    <>
      <Card title="Исходная система">
        <p>
          Метод Гаусса сводит систему к треугольной последовательным исключением неизвестных. Затем из
          последнего уравнения находят последнюю неизвестную и подставляют её в предыдущие уравнения.
          Этот этап называют обратным ходом.
        </p>
        <div className={s.formula}>
          3,1x₁ + 2,8x₂ + 1,9x₃ = 0,2
          <br />
          1,9x₁ + 3,1x₂ + 2,1x₃ = 2,1
          <br />
          7,5x₁ + 3,8x₂ + 4,8x₃ = 5,6
        </div>
        <p>
          Неизвестные x₁, x₂ и x₃ образуют столбец x. В каждой строке перед ними стоят коэффициенты из
          условия варианта 2. Найденная тройка должна удовлетворять всем трём уравнениям.
        </p>
      </Card>
      <div className={s.split}>
        <Card title="Расширенная матрица">
          <p>
            К матрице коэффициентов A справа приписан столбец свободных членов b. Каждая строка этой
            расширенной матрицы соответствует одному уравнению. Обозначение Rᵢ относится ко всей строке с
            номером i, включая правую часть.
          </p>
          <MethodTables
            names={['Исходные строки', 'Первое исключение', 'Второе исключение']}
            selected={k}
          >
            {(stage) => (
              <>
                <Table
                  head={['Строка', 'x₁', 'x₂', 'x₃', 'Правая часть']}
                  rows={stages[stage].map((r, i) => [i + 1, ...r])}
                />
                <p>
                  {
                    [
                      'Умножаем каждое уравнение на 10. Теперь все коэффициенты целые.',
                      'Исключаем x₁ из второй и третьей строк. R₂ ← 31R₂ − 19R₁, R₃ ← 31R₃ − 75R₁.',
                      'Исключаем x₂ из третьей строки. R₃ ← 429R₃ + 922R₂. Затем находим x₃, x₂ и x₁ обратной подстановкой.',
                    ][stage]
                  }
                </p>
              </>
            )}
          </MethodTables>
        </Card>
        <Card title="Метод Гаусса">
          <p>
            Невязка Ax − b показывает, насколько нарушены уравнения при подстановке найденного решения.
            Норма ‖Ax − b‖∞ равна наибольшему модулю компоненты невязки. Для её расчёта берут исходные A
            и b и значения x до округления для вывода в таблицу.
          </p>
          <Stats
            items={[
              ['Решение', vector(x, 5)],
              ['Невязка ‖Ax − b‖∞', sci(residual(x))],
            ]}
          />
          <Steps step={k} max={2} set={set} />
        </Card>
      </div>
      <StudyFigure lab models={['residual']} />
      <Note title="Точный ответ.">
        x = (−11738, −13591, 40180)ᵀ / 9497. По условию все вычисления № 5 проводят в Mathcad. Здесь
        можно независимо проверить результат.
      </Note>
    </>
  )
}
export function Iterations({ compact = false }: { compact?: boolean }) {
  const [k, set] = useState(1),
    [metric, switchMetric] = useState(1),
    [p, precision] = useState(2)
  const eps = 10 ** (-4 - 2 * p),
    logs = [iterate(false, eps), iterate(true, eps)],
    names = ['Якоби', 'Гаусс — Зейдель']
  const lines = logs.map((log, i): Curve => ({
    name: names[i],
    points: log.slice(metric).map((r, j) => [j + metric, Math.log10(metric ? r.bound : r.res)]),
    dots: true,
  }))
  const end = Math.max(...logs.map((l) => l.length - 1))
  if (metric)
    lines.push({
      name: 'Допуск ε',
      points: [
        [1, Math.log10(eps)],
        [end, Math.log10(eps)],
      ],
      dash: true,
      color: colors.reused,
    })
  const chart = (
    <div className={s.split}>
      <Card
        title={
          compact
            ? metric
              ? 'Оценка погрешности'
              : 'Невязка системы'
            : 'Сходимость итерационных методов'
        }
        extra={<span>{metric ? 'log₁₀ Eₖ' : 'log₁₀ ‖Ax − b‖∞'}</span>}
      >
        <Plot
          label="Сходимость итерационных методов"
          lines={lines}
          domain={[metric, end]}
          xLabel="k"
          yLabel="log₁₀"
        />
        <p className={s.hint}>
          {metric
            ? 'Каждый метод останавливается, когда оценка погрешности Eₖ впервые не превышает ε. На начальном шаге оценки ещё нет.'
            : 'Невязку вычисляем в исходной системе. Ордината −6 соответствует невязке 10⁻⁶. Остановку определяет оценка погрешности Eₖ.'}
        </p>
      </Card>
      <Card title="Параметры">
        <Tabs labels={['Невязка', 'Оценка Eₖ']} label="Величина" index={metric} set={switchMetric} />
        <Choice label="Точность ε" items={['10⁻⁴', '10⁻⁶', '10⁻⁸', '10⁻¹⁰']} index={p} set={precision} />
        {!bookMode && !compact && <Choice label="Таблица шагов" items={names} index={k} set={set} />}
        <Stats
          items={logs.map((l, i) => [
            names[i] + ', шаг ' + (l.length - 1),
            (metric ? 'Eₖ = ' : '‖r‖∞ = ') + sci(metric ? l.at(-1)!.bound : l.at(-1)!.res),
          ])}
        />
        <p className={s.hint}>
          В методе Якоби все координаты берут с прошлого шага. В методе Гаусса — Зейделя обновлённые
          координаты сразу используют в следующих строках.
        </p>
      </Card>
    </div>
  )
  if (compact) return <MethodPanel>{chart}</MethodPanel>
  return (
    <>
      {chart}
      <Card title={bookMode ? 'Таблицы шагов' : names[k]}>
        <p>
          Для сходимости преобразуем систему к виду Cx = u со строгим диагональным преобладанием. В
          каждой строке модуль диагонального элемента больше суммы модулей остальных коэффициентов.
        </p>
        <p>
          Пусть D — диагональная часть C. Чтобы получить начальное приближение x⁽⁰⁾ = D⁻¹u, делим каждую
          компоненту правой части u на соответствующий диагональный элемент C.
        </p>
        <p>
          На шаге k выбираем наибольшее по модулю изменение координаты. Умножив его на 5/7, получаем
          оценку погрешности Eₖ = (5/7)‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖∞. Как только Eₖ ≤ ε, погрешность каждой координаты
          не превышает выбранного допуска ε. Для начального вектора такой оценки ещё нет.
        </p>
        <MethodTables names={names} selected={k}>
          {(method) => (
            <Table
              head={['k', 'x₁', 'x₂', 'x₃', 'Оценка Eₖ', 'Невязка']}
              rows={logs[method].map((r, j) => [
                j,
                ...r.x.map((v) => fmt(v, 10)),
                j ? sci(r.bound) : '—',
                sci(r.res),
              ])}
              active={logs[method].length - 1}
            />
          )}
        </MethodTables>
        <p>
          При выбранном допуске метод Гаусса — Зейделя сходится быстрее, чем метод Якоби. Разница в числе
          шагов равна {logs[0].length - logs[1].length}.
        </p>
      </Card>
      <Card title="Переход к системе Cx = u">
        <p>
          Спектральный радиус матрицы — наибольший модуль её собственных значений. У исходной матрицы
          итераций Якоби он равен примерно 1,6724. Умножим расширенную матрицу на 10 и заменим строки их
          линейными комбинациями. Определитель матрицы замены равен 3, поэтому преобразование обратимо.
          Первые три числовых столбца полученной таблицы образуют матрицу C, последний — вектор u.
        </p>
        <p>
          В каждой строке C делим сумму модулей внедиагональных элементов на модуль диагонального.
          Наибольшее отношение равно 5/12. Его можно взять за коэффициент сжатия q в обоих методах.
          Отсюда множитель q/(1 − q) = 5/7 в оценке Eₖ.
        </p>
        <Table
          head={['Комбинация', 'x₁', 'x₂', 'x₃', 'u']}
          textColumns={[0]}
          rows={C.map((row, i) => [['R₁ − R₂', '2R₁ + R₂ − R₃', '−7R₁ + 4R₂ + 2R₃'][i], ...row])}
        />
      </Card>
    </>
  )
}
function Eigen() {
  function complex([r, i]: number[]) {
    return fmt(r, 8) + (i ? ' ' + (i < 0 ? '−' : '+') + ' ' + fmt(Math.abs(i), 8) + 'i' : '')
  }
  return (
    <Card title="Собственные значения и векторы">
      <p>
        Ненулевой вектор v называют собственным вектором матрицы A, если умножение на A равносильно
        умножению этого вектора на число λ. Это число называют собственным значением. Все такие числа
        образуют спектр матрицы. Чтобы найти их, составим характеристическое уравнение det(λI − A) = 0.
      </p>
      <p className={s.formula}>λ³ − 11λ² + 11,82λ − 9,497 = 0</p>
      <p>
        Здесь I — единичная матрица третьего порядка. Многочлен получен раскрытием определителя. Для
        каждого корня λ решаем систему Av = λv, выбирая v₃ = 1. В записи комплексных чисел i — мнимая
        единица, для которой i² = −1.
      </p>
      <Table
        head={['λ', 'v₁', 'v₂', 'v₃', '‖Av − λv‖∞']}
        rows={spectrum().map((r) => [complex(r.lambda), ...r.vector.map(complex), sci(r.error)])}
      />
      <p>
        В последнем столбце показан наибольший модуль компоненты разности Av − λv. Для точной пары он
        равен нулю. У матрицы есть одно действительное собственное значение и два комплексно-сопряжённых.
        Их сумма равна следу матрицы 11, а произведение — определителю 9,497.
      </p>
    </Card>
  )
}
export function Linear() {
  return (
    <LabSections
      chapter={5}
      sections={{
        gauss: <Gauss />,
        iterations: <Iterations />,
        spectrum: <Eigen />,
      }}
    />
  )
}

const polynomials = [
  '3',
  '3 + 4x',
  '3 + 4x',
  '3 + 4x − 9x³/2',
  '3 + 4x − 9x³/2',
  '3 + 4x − 9x³/2 + 81x⁵/40',
]
const indices = ['₀', '₁', '₂', '₃', '₄', '₅']
function errorSegment(x: number, f: number, p: number, name: string): Curve {
  return {
    name: 'Макс. ошибка ' + name,
    points: [
      [x, f],
      [x, p],
    ],
    dots: true,
    color: '#b13055',
  }
}

export function Series({ trig, compact = false }: { trig: boolean; compact?: boolean }) {
  const [wide, set] = useState(trig ? 1 : 0),
    [errorView, switchView] = useState(0),
    [choice, select] = useState(0)
  const b = wide ? Math.PI : 1
  const family = useMemo(
    () =>
      range(6).map((i) => {
        const f = trig ? fourier(i) : taylor(i)
        return { name: (trig ? 'S' : 'P') + indices[i], f, ...errors(original, f, -b, b) }
      }),
    [trig, b],
  )
  const lines = errorView ? [] : [curve('F(x)', original, -b, b)]
  family.forEach((v, i) => {
    if (choice ? i !== choice - 1 : !trig && (i === 2 || i === 4)) return
    const name = !choice && !trig && (i === 1 || i === 3) ? v.name + ' = ' + family[i + 1].name : v.name
    const fn = errorView ? (x: number) => Math.abs(original(x) - v.f(x)) : v.f
    lines.push({ ...curve(name, fn, -b, b, palette[i + 1]), dash: !errorView })
  })
  const item = family[choice ? choice - 1 : 5]
  const degree = choice ? choice - 1 : 5
  const study = useMemo(() => (trig ? undefined : taylorStudy(degree, b)), [trig, degree, b])
  lines.push(
    errorSegment(
      item.at,
      errorView ? 0 : original(item.at),
      errorView ? item.max : item.f(item.at),
      item.name,
    ),
  )
  const chart = (
    <div className={s.split}>
      <Card
        title={
          compact ? (
            errorView ? (
              'Абсолютная погрешность'
            ) : (
              'Функция и приближения'
            )
          ) : (
            <span className={s.formula}>F(x) = 3 + x + sin(3x)</span>
          )
        }
        extra={<span>{wide ? '[−π, π]' : '[−1, 1]'}</span>}
      >
        <Plot
          label={errorView ? 'Абсолютная погрешность приближений' : 'Функция и приближения'}
          lines={lines}
          domain={[-b, b]}
          yLabel={errorView ? 'Ошибка' : 'y'}
        />
        <p className={s.hint}>
          Максимум ошибки {item.name} на сетке достигается при x ≈ {fmt(item.at)}.
          {trig
            ? ' На концах отрезка частичные суммы принимают среднее значение односторонних пределов.'
            : ' При x = 0 все многочлены совпадают с функцией.'}
        </p>
      </Card>
      <Card title={trig ? 'Ряд Фурье' : 'Ряд Тейлора'}>
        <Tabs labels={['Функция', 'Ошибка']} label="Вид графика" index={errorView} set={switchView} />
        <Choice
          label="Графики"
          items={['Все приближения', ...family.map((v) => v.name)]}
          index={choice}
          set={select}
        />
        {!trig && <Choice label="Отрезок" items={['[−1, 1]', '[−π, π]']} index={wide} set={set} />}
        <Stats
          items={[
            [item.name + ' · макс. ошибка', fmt(item.max)],
            ['Среднеквадратичная', fmt(item.rms)],
          ]}
        />
      </Card>
    </div>
  )
  if (compact) return <MethodPanel>{chart}</MethodPanel>
  return (
    <>
      {study && <StudyFigure lab models={['taylor']} overrides={{ taylor: study }} />}
      {chart}
      <Card title="Оценка погрешности" extra={<span>Сетка из 20 001 точки</span>}>
        <p>
          {trig
            ? 'Частичная сумма Sₙ ряда Фурье включает постоянную часть a₀/2 и гармоники с номерами от 1 до n. В строке с номером k стоят коэффициенты aₖ при cos(kx) и bₖ при sin(kx).'
            : 'Многочлен Маклорена Pₙ совпадает с функцией в нуле по значению и всем производным до порядка n включительно. Коэффициент при xᵏ получают делением производной порядка k в нуле на факториал числа k.'}
        </p>
        <p>
          Значения F и приближения вычисляют в одних и тех же точках x. Аргументы синусов и косинусов
          выражены в радианах. Максимальная ошибка — наибольший модуль разности между функцией и
          приближением на сетке. Среднеквадратичная ошибка — квадратный корень из среднего квадрата этой
          разности.
        </p>
        <Table
          head={[
            trig ? 'Сумма' : 'Степень',
            trig ? 'aₖ' : 'Многочлен',
            ...(trig ? ['bₖ'] : []),
            'Макс. ошибка',
            'Среднеквадратичная',
          ]}
          active={choice - 1}
          textColumns={trig ? [0] : [0, 1]}
          rows={family.map((v, i) => [
            v.name,
            ...(trig ? [i ? 0 : 6, i ? fmt(sineCoefficient(i)) : '—'] : [polynomials[i]]),
            fmt(v.max),
            fmt(v.rms),
          ])}
        />
        <p>
          {trig
            ? 'Постоянная часть равна 3, все aₖ при k ≥ 1 равны нулю. Интегрирование x sin(kx) на [−π, π] и деление на π дают bₖ = 2(−1)ᵏ⁺¹/k. При k = 3 добавляем 1. На концах отрезка каждая сумма равна 3, среднему односторонних пределов периодического продолжения.'
            : 'У синуса в нуле чётные производные равны нулю, поэтому P₁ совпадает с P₂, а P₃ с P₄. Ряд хорошо приближает функцию возле нуля. На широком отрезке аргумент синуса достигает 3π, и пятой степени недостаточно.'}
        </p>
      </Card>
    </>
  )
}
function Interpolation({ useNewton }: { useNewton: boolean }) {
  const [i, choose] = useState(0),
    [shown, show] = useState(0),
    [nodes, set] = useState(randomNodes)
  const f = functions[i]
  const models = useMemo(
    () =>
      (useNewton ? [newton(f, nodes), newton(f, chebyshev)] : [lagrange(f, 3), lagrange(f, 4)]).map(
        (m, k) => ({
          ...m,
          name: (useNewton ? ['Случайные узлы', 'Чебышёв'] : ['L₃', 'L₄'])[k],
          ...errors(f, m.evaluate, 0, 2),
        }),
      ),
    [useNewton, f, nodes],
  )
  function shuffle() {
    let xs: number[]
    do {
      xs = range(5)
        .map(() => Math.random() * 2)
        .sort((a, b) => a - b)
    } while (xs.some((x, j) => j > 0 && x - xs[j - 1] < 0.02))
    set(xs)
  }
  const model = models[shown]
  return (
    <>
      <div className={s.split}>
        <Card
          title={
            <span className={s.formula}>{i ? 'g(x) = (3x⁵ + 1)/(2x + 3)' : 'f(x) = x sin(x²)'}</span>
          }
          extra={<span>[0, 2]</span>}
        >
          <Plot
            label="Интерполяция на отрезке от 0 до 2"
            lines={[
              curve(i ? 'g(x)' : 'f(x)', f, 0, 2),
              ...models.map((m) => ({ ...curve(m.name, m.evaluate, 0, 2), dash: true })),
              ...model.nodes.map((x, j): Curve => ({
                name: j ? '' : 'Узлы',
                points: [[x, f(x)]],
                dots: true,
                color: colors.reused,
              })),
              errorSegment(model.at, f(model.at), model.evaluate(model.at), model.name),
            ]}
            domain={[0, 2]}
          />
          <p className={s.hint}>
            В отмеченных узлах приближение совпадает с функцией. Наибольшее отклонение на сетке равно{' '}
            {fmt(model.max)} при x ≈ {fmt(model.at)}.
          </p>
        </Card>
        <Card title={useNewton ? 'Метод Ньютона' : 'Метод Лагранжа'}>
          <Choice
            label="Функция"
            items={['f(x) = x sin(x²)', 'g(x) = (3x⁵ + 1)/(2x + 3)']}
            index={i}
            set={choose}
          />
          <Choice
            label="Узлы и погрешность"
            items={models.map((m) => m.name)}
            index={shown}
            set={show}
          />
          <p className={s.hint}>
            {useNewton
              ? 'Сравниваем пять случайных узлов с узлами Чебышёва — корнями многочлена T₅, перенесёнными на [0, 2].'
              : 'Сравниваем два набора из четырёх и пяти равноотстоящих узлов, включая концы отрезка.'}
          </p>
          {useNewton && (
            <>
              <Button className={s.solid} onClick={shuffle}>
                <Shuffle />
                Новые узлы
              </Button>
              <Button onClick={() => set(randomNodes)}>Исходные узлы</Button>
            </>
          )}
        </Card>
      </div>
      <Card title="Погрешность на сетке">
        <p>
          В узлах интерполяционный многочлен совпадает с функцией. Чтобы оценить точность между узлами,
          вычисляем модуль разности на сетке. В таблице приведены его максимум, точка достижения
          максимума и квадратный корень из среднего квадрата ошибки.
        </p>
        <Table
          head={['Модель', 'Макс. ошибка', 'При x', 'Среднеквадратичная']}
          textColumns={[0]}
          active={shown}
          rows={models.map((v) => [v.name, fmt(v.max), fmt(v.at), fmt(v.rms)])}
        />
        <p>
          На сетке из 20 001 точки меньшую максимальную ошибку даёт вариант «
          {models[0].max < models[1].max ? models[0].name : models[1].name}».
        </p>
      </Card>
      <Card title={useNewton ? 'Коэффициенты Ньютона' : 'Многочлены Лагранжа'}>
        <p>
          {useNewton
            ? 'В формуле Ньютона c₀ — значение функции в первом узле. Каждый следующий коэффициент cⱼ равен разделённой разности порядка j по первым j + 1 узлам.'
            : 'В формуле Лагранжа значение yⱼ в узле xⱼ умножают на базисный многочлен. Он равен единице в этом узле и нулю во всех остальных.'}
        </p>
        <p className={s.formula}>
          {useNewton
            ? 'P(x) = c₀ + c₁(x − x₀) + … + c₄(x − x₀)⋯(x − x₃)'
            : 'Lₙ(x) = Σⱼ yⱼ ∏ₖ≠ⱼ (x − xₖ)/(xⱼ − xₖ)'}
        </p>
        <p>
          Здесь x — точка, в которой нужно найти приближение, а xⱼ — узел с номером j. Нумерацию начинаем
          с нуля. Значение yⱼ получаем подстановкой xⱼ в выбранную функцию.{' '}
          {useNewton
            ? 'Например, c₁ = (y₁ − y₀)/(x₁ − x₀) равен наклону прямой через первые два узла графика.'
            : 'Индекс n на единицу меньше числа узлов. Знак Σ означает сумму по всем j от 0 до n, а ∏ — произведение по всем k от 0 до n, кроме j. Узлы должны быть различны.'}
        </p>
        {models.map((m) => (
          <div key={m.name}>
            <h3>{m.name}</h3>
            <Table
              head={['j', 'xⱼ', useNewton ? 'cⱼ' : 'yⱼ']}
              rows={m.nodes.map((x, j) => [j, fmt(x, 9), fmt(m.values[j], 9)])}
            />
          </div>
        ))}
      </Card>
    </>
  )
}
export function Approx() {
  return (
    <LabSections
      chapter={6}
      sections={{
        taylor: <Series key="taylor" trig={false} />,
        fourier: <Series key="fourier" trig />,
        lagrange: <Interpolation key="lagrange" useNewton={false} />,
        newton: <Interpolation key="newton" useNewton />,
      }}
    />
  )
}

const rootEps = 1e-4
const checks = ['(bₖ − aₖ)/2', '|H(xₖ)|/0,88', '|xₖ − xₖ₋₁|', '(0,56/0,44)·|xₖ − xₖ₋₁|']

function RootStep({
  pair,
  method,
  step,
  data,
}: {
  pair: number
  method: number
  step: number
  data: ReturnType<typeof root>
}) {
  const [whole, setWhole] = useState(0)
  const { a, b, results, intervals, reference } = data
  const { h, dh, phi, left, fixed } = branch(pair)
  const { history } = results[method]
  const x = history[step],
    next = history[step + 1]
  const simple = method === 3
  const [lo, hi] = intervals[step] ?? [a, b]
  const radius = Math.max(Math.abs(x - reference) * 1.35, 2e-5)
  const bounds: Point = whole
    ? [a, b]
    : method === 0
      ? [lo, hi]
      : [Math.max(a, reference - radius), Math.min(b, reference + radius)]
  const [l, r] = bounds
  const traces: Trace[] = []
  const marks: Mark[] = [{ label: 'xₖ', color: colors.current, point: [x, simple ? x : h(x)] }]
  if (simple)
    traces.push({
      label: 'y = x',
      points: [
        [l, l],
        [r, r],
      ],
      dashed: true,
    })
  if (next !== undefined) {
    if (method === 1 || method === 2) {
      const slope = method === 1 ? dh(x) : (h(x) - h(fixed)) / (x - fixed)
      const line = (t: number): Point => [t, h(x) + slope * (t - x)]
      traces.push({ label: method === 1 ? 'Касательная' : 'Хорда', points: [line(l), line(r)] })
      if (method === 2 && fixed >= l && fixed <= r)
        marks.push({ label: 'Фиксированный конец', color: colors.fixed, point: [fixed, h(fixed)] })
    }
    if (simple)
      traces.push({
        label: 'Шаг',
        points: [
          [x, x],
          [x, next],
          [next, next],
        ],
      })
    marks.push({ label: 'xₖ₊₁', color: colors.next, point: [next, simple ? next : 0] })
  }
  const rule = [
    'H(xₖ) ' +
      (h(x) > 0 ? '> 0. Оставляем левую' : '< 0. Оставляем правую') +
      ' половину со сменой знака. Её середина даёт новое приближение.',
    'Касательная в точке с абсциссой xₖ пересекает ось в точке xₖ₊₁ = xₖ − H(xₖ)/H′(xₖ).',
    'Хорду проводим через текущую точку графика и точку с фиксированной абсциссой ' +
      fmt(fixed, 7) +
      '. Пересечение хорды с осью даёт новое приближение.',
    'От диагонали идём по вертикали к графику φ(x) = x − H(x)/2. Возвращаемся на диагональ по горизонтали, получая xₖ₊₁ = φ(xₖ).',
  ][method]
  return (
    <Card
      title="Уточнение корня"
      extra={
        <Tabs labels={['Шаг', 'Весь отрезок']} label="Масштаб построения" index={whole} set={setWhole} />
      }
    >
      <p className={s.formula}>
        H(x) = x − {pair ? 2 * pair + 1 : ''}π/4 {left ? '−' : '+'} arcsin(1/x²)/2
      </p>
      <MethodGraph
        label={results[method].name + ', шаг ' + step + ', x ≈ ' + fmt(x, 9)}
        bounds={bounds}
        fn={simple ? phi : h}
        name={simple ? 'y = φ(x)' : 'y = H(x)'}
        keep={method === 0 ? intervals[step + 1] : undefined}
        traces={traces}
        marks={marks}
      />
      <p className={s.hint}>
        {next === undefined
          ? 'Условие остановки выполнено. Для проверки подставляем xₖ в исходную функцию F(x) = x² cos(2x) + 1.'
          : rule + ' Получаем xₖ₊₁ ≈ ' + fmt(next, 9) + '.'}
      </p>
    </Card>
  )
}

export function Roots({ compact = false, initial = 0 }: { compact?: boolean; initial?: number }) {
  const [index, select] = useState(0),
    [mode, choose] = useState(initial),
    [detail, zoom] = useState(0),
    [step, setStep] = useState(0)
  const roots = useMemo(() => range(6).map((i) => root(i, rootEps)), [])
  const { a, b, reference, results } = roots[index]
  const edge = Math.ceil(reference) + 0.5
  const [lo, hi] = detail ? [a, b] : [-edge, edge]
  const { history, estimates } = results[mode]
  const x = history[step],
    estimate = estimates[step]
  const pairSlider = (
    <Range
      min={1}
      max={6}
      label="Пара корней"
      value={index + 1}
      set={(i) => {
        select(i - 1)
        setStep(0)
      }}
    />
  )
  const chart = (
    <>
      <Tabs
        labels={results.map((r) => r.name)}
        label="Метод"
        index={mode}
        set={(i) => {
          choose(i)
          setStep(0)
        }}
      />
      <div className={s.split}>
        <RootStep pair={index} method={mode} step={step} data={roots[index]} />
        <Card title="Проверка шага" extra={<span>ε = 10⁻⁴</span>}>
          {compact && pairSlider}
          <Stats
            items={[
              ['xₖ', fmt(x, 10)],
              ['Невязка |F(xₖ)|', sci(Math.abs(F(x)))],
              ['Ошибка |xₖ − x*|', sci(Math.abs(x - reference))],
              [
                'Оценка ' + checks[mode],
                estimate === null ? '—' : sci(estimate) + (estimate <= rootEps ? ' ≤ ε' : ' > ε'),
              ],
            ]}
          />
          <p className={s.hint}>
            {estimate === null
              ? 'Для оценки по длине шага нужны два последовательных приближения.'
              : estimate <= rootEps
                ? 'Оценка не превышает допуска. Поиск завершён.'
                : 'Оценка превышает допуск. Требуется ещё один шаг.'}
          </p>
          <Steps key={index + '-' + mode} step={step} max={history.length - 1} set={setStep} />
        </Card>
      </div>
    </>
  )
  if (compact) return <MethodPanel>{chart}</MethodPanel>
  return (
    <>
      <div className={s.split}>
        <Card
          title={<span className={s.formula}>F(x) = x² cos(2x) + 1</span>}
          extra={<span>ε = 10⁻⁴</span>}
        >
          <Plot
            label="Корни уравнения"
            lines={[curve('F(x)', F, lo, hi)]}
            domain={[lo, hi]}
            band={[a, b]}
            marker={[reference, 0]}
            caption={'x ≈ ' + fmt(reference)}
          />
          <p className={s.hint}>
            Искомые значения x — абсциссы пересечений графика с горизонтальной осью. Аргумент 2x выражен
            в радианах. Выделен отрезок от a до b для положительного корня выбранной пары.
          </p>
        </Card>
        <Card title="Отделение корней">
          {pairSlider}
          <Tabs labels={['Общий вид', 'Вблизи корня']} index={detail} set={zoom} label="Масштаб" />
          <Stats
            items={[
              [<span>Отрезок [a, b]</span>, '[' + fmt(a, 5) + ' ; ' + fmt(b, 5) + ']'],
              ['Контрольные корни', '±' + fmt(reference, 9)],
            ]}
          />
        </Card>
      </div>
      <StudyFigure lab models={['roots']} />
      {chart}
      <Card title="Четыре метода" extra={<span>Положительный корень № {index + 1}</span>}>
        <p>
          Отделить корень — значит найти отрезок, на котором он единственный. На выбранном отрезке четыре
          метода уточняют корень равносильного уравнения H(x) = 0. Для независимой проверки контрольный
          корень x* вычислен делением пополам непосредственно для F.
        </p>
        <Table
          head={['Метод', 'Шаги', 'Приближение', '|F(x)|', 'Ошибка по x']}
          textColumns={[0]}
          rows={results.map((m) => [
            m.name,
            m.history.length - 1,
            fmt(m.x, 9),
            fmt(Math.abs(F(m.x)), 8),
            sci(m.error),
          ])}
        />
        <p>
          Невязка по модулю |F(x)| показывает, насколько значение функции отличается от нуля. Погрешность
          по x — расстояние от приближения до контрольного корня. Именно это расстояние сравнивают с
          допуском ε при проверке результата.
        </p>
      </Card>
      <Card title="Последовательные приближения">
        <p>
          При делении пополам оставляют половину отрезка со сменой знака. В методах Ньютона и хорд
          следующую точку находят по пересечению оси абсцисс с касательной или хордой соответственно. В
          методе простой итерации к текущему приближению применяют одно и то же отображение.
        </p>
        <p>
          В строке k = 0 стоит начальная точка. В остальных строках xₖ — результат шага k. Столбец F(xₖ)
          сохраняет знак функции, а |xₖ − x*| показывает ошибку по аргументу.
        </p>
        <p>
          Для остановки каждый метод сравнивает с ε свою оценку ошибки. При делении пополам это половина
          текущей длины отрезка, у Ньютона — |H(xₖ)|/0,88. В методе хорд берут длину последнего шага |xₖ
          − xₖ₋₁|, а в простой итерации умножают её на 0,56/0,44.
        </p>
        <MethodTables names={results.map((r) => r.name)} selected={mode}>
          {(method) => (
            <Table
              active={bookMode ? undefined : step}
              head={['k', 'xₖ', 'F(xₖ)', '|xₖ − x*|', 'Оценка']}
              rows={results[method].history.map((v, j) => [
                j,
                fmt(v, 10),
                fmt(F(v), 9),
                sci(Math.abs(v - reference)),
                results[method].estimates[j] === null ? '—' : sci(results[method].estimates[j]!),
              ])}
            />
          )}
        </MethodTables>
      </Card>
      <Card title="Все шесть пар и правило для остальных корней">
        <p>
          F чётная. На каждом участке отрицательного косинуса от α = π/4 + πn до β = 3π/4 + πn, n ≥ 0,
          получаем два положительных корня. В левой половине решаем H = x − α − arcsin(1/x²)/2 = 0, в
          правой H = x − β + arcsin(1/x²)/2 = 0. На выбранных отрезках обе функции возрастают, 0,88 &lt;
          H′ &lt; 2. Для простой итерации используем x − H(x)/2.
        </p>
        <p>
          Целое число n нумерует участки от нуля. Границы α и β находят из условия cos(2x) = 0. Первому
          участку соответствуют пары 1 и 2. Во всех формулах для H берут x &gt; 1, чтобы аргумент
          арксинуса был меньше единицы. В последнем столбце выбрана наибольшая ошибка по x среди четырёх
          методов.
        </p>
        <Table
          head={['Пара', 'a', 'b', '±x*', 'Макс. ошибка']}
          rows={roots.map((v, i) => [
            i + 1,
            fmt(v.a),
            fmt(v.b),
            '±' + fmt(v.reference, 9),
            sci(Math.max(...v.results.map((r) => r.error))),
          ])}
        />
      </Card>
    </>
  )
}
