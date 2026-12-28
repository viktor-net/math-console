import { useContext, useLayoutEffect, useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { ArrowDown, ArrowUpLeft } from 'lucide-react'
import {
  Choice,
  LabSections,
  MethodTables,
  Steps,
  Range,
  Card,
  Stats,
  Note,
  Table,
  Tabs,
  fmt,
  sci,
  vector,
} from '../Controls'
import { Plot, curve, palette, type Curve } from '../Plot'
import { StudyFigure } from '../StudyFigure'
import { GraphLinks, GraphTarget } from '../GraphLinks'
import { colors, MethodGraph, MethodPanel } from './MethodGraph'
import { OptimizationSurface, useSearchPath } from '../OptimizationSurface'
import { bookMode } from '../print/bookMode'
import { grid, type Point } from '../math/common.ts'
import { methods, minimize, quartic, target, excess } from '../math/minimum.ts'
import { objective, solid } from '../math/search.ts'
import s from '../Layout.module.css'
import views from './Optimization.module.css'

const rules = [
  'Сравниваем значения функции в точках m − δ и m + δ, где m — середина отрезка, а δ = ε/10. Часть отрезка со стороны большего значения исключаем из поиска.',
  'Вычисляем значения функции в середине отрезка и в серединах обеих половин. В центре нового отрезка оставляем точку с наименьшим значением функции.',
  'Каждая пробная точка делит отрезок в золотом отношении. Меньшая часть относится к большей так же, как большая ко всему отрезку. При каждом сужении сохраняем одно из двух вычисленных значений.',
  'Числа Фибоначчи начинаются с 0 и 1, каждое следующее равно сумме двух предыдущих. Находим наименьшее n, при котором 2/Fₙ < ε. Пробные точки определяются отношениями Fₙ₋₂/Fₙ и Fₙ₋₁/Fₙ. После сужения отрезка уменьшаем n на единицу.',
]
function IntervalPlot({
  result,
  step,
  compact,
}: {
  result: ReturnType<typeof minimize>
  step: number
  compact: boolean
}) {
  const [whole, setWhole] = useState(0)
  const { steps } = result
  const { bounds, probes } = steps[step]
  const next = steps[step + 1]
  const [a, b] = bounds
  const zoom = !whole && b - a < 0.02
  const fn = zoom ? excess : quartic
  const names = probes.length === 3 ? ['u', 'm', 'v'] : ['u', 'v']
  const marks = probes.map((x, i) => {
    const reused = steps[step - 1]?.probes.includes(x)
    return {
      label: !next ? 'Результат' : names[i] + (reused ? ' · повторно' : ''),
      color: !next
        ? colors.next
        : reused
          ? colors.reused
          : [colors.current, colors.next, colors.fixed][i],
      point: [x, fn(x)] as Point,
    }
  })
  marks.unshift({ label: 'Минимум', color: '#236eaa', point: [target, fn(target)] })
  const values = probes.map(quartic)
  const lowest = names[values.indexOf(Math.min(...values))]
  const compare =
    values.length === 3
      ? 'Наименьшее значение получено в точке ' + lowest + '.'
      : 'f(u) ' + (values[0] < values[1] ? '<' : values[0] > values[1] ? '>' : '=') + ' f(v).'
  return (
    <Card
      title={compact ? 'Сравнение проб' : <span className={s.formula}>f(x) = 3x⁴ − 37x + 13</span>}
      extra={
        <Tabs label="Масштаб поиска" labels={['Шаг', 'Весь отрезок']} index={whole} set={setWhole} />
      }
    >
      <MethodGraph
        label="График целевой функции и отрезок поиска минимума"
        bounds={whole ? [0, 2] : bounds}
        fn={fn}
        name={zoom ? 'f(x) − f(x*)' : 'f(x)'}
        keep={next?.bounds}
        marks={marks}
      />
      {next ? (
        <p className={s.hint}>
          {names.map((n, i) => n + ' ≈ ' + fmt(probes[i], 9)).join(', ')}. {compare}{' '}
          {values.length === 2 && 'Разность f(v) − f(u) ≈ ' + fmt(values[1] - values[0], 7) + '. '}
          {next.bounds[0] === a
            ? 'Отбрасываем правую часть'
            : next.bounds[1] === b
              ? 'Отбрасываем левую часть'
              : 'Отбрасываем обе крайние части'}
          , оставляем [{fmt(next.bounds[0], 9)}; {fmt(next.bounds[1], 9)}].
        </p>
      ) : (
        <p className={s.hint}>
          Поиск завершён. Минимум достигается при x* ≈ {fmt(target, 9)}. Ошибка по аргументу равна{' '}
          {sci(result.error)}.
        </p>
      )}
    </Card>
  )
}

export function OneVariable({
  scheme,
  initial = 2,
  compact = false,
}: {
  scheme: boolean
  initial?: number
  compact?: boolean
}) {
  const [method, pick] = useState(initial),
    [precision, change] = useState(4),
    [k, set] = useState(0)
  const eps = 10 ** (-2 - precision)
  const results = methods.map((_, i) => minimize(i, eps)),
    current = results[method],
    last = current.steps.length - 1
  const {
    bounds: [a, b],
  } = current.steps[k]
  function select(i: number) {
    pick(i)
    set(0)
  }
  if (scheme)
    return (
      <Card title={bookMode ? methods[method] : 'Схемы алгоритмов'}>
        {!bookMode && <Tabs label="Алгоритм" labels={methods} index={method} set={select} />}
        <p>
          На каждом шаге a и b — границы участка поиска, u и v — пробные точки. Сравниваем значения f(x)
          = 3x⁴ − 37x + 13, чтобы оставить участок с минимумом. Допуск ε задаёт требуемую точность по
          аргументу x.
        </p>
        <div className={s.flow}>
          <span>Начальный отрезок [0, 2]. Допуск ε = 10⁻⁶.</span>
          <ArrowDown size={18} />
          <span>
            {
              [
                'm = (a + b)/2, u = m − δ, v = m + δ, δ = ε/10',
                'm = (a + b)/2, u = (a + m)/2, v = (m + b)/2',
                'q = (√5 − 1)/2, u = b − q(b − a), v = a + q(b − a)',
                'Выбираем n = 32, u = a + (b − a)Fₙ₋₂/Fₙ, v = a + (b − a)Fₙ₋₁/Fₙ',
              ][method]
            }
          </span>
          <ArrowDown size={18} />
          <span>
            {
              [
                'Если f(u) < f(v), оставляем [a, v]. При f(u) > f(v) оставляем [u, b], а при равенстве значений — [u, v].',
                'Если наименьшее значение получено в точке u, оставляем [a, m], в точке m — [u, v], в точке v — [m, b].',
                'Если f(u) < f(v), оставляем [a, v]. В остальных случаях оставляем [u, b].',
                'Если f(u) < f(v), оставляем [a, v]. В остальных случаях оставляем [u, b]. Уменьшаем n на единицу.',
              ][method]
            }
          </span>
          <ArrowDown size={18} />
          <span>
            Выполнено ли условие остановки {['b − a ≤ 2ε', 'b − a ≤ ε', 'b − a ≤ ε', 'n = 3'][method]}?
          </span>
          <ArrowUpLeft size={18} />
          <span>
            {method === 3
              ? 'Если условие не выполнено, сохраняем одну пробную точку и отражаем её относительно середины нового отрезка, чтобы получить вторую.'
              : 'Если условие не выполнено, повторяем сравнение на новом отрезке.'}
          </span>
          <ArrowDown size={18} />
          <span>
            При выполнении условия принимаем за приближение x{' '}
            {method < 2
              ? 'середину отрезка'
              : method === 2
                ? 'правую пробную точку'
                : 'общую точку двух совпавших проб'}{' '}
            и указываем значение f(x).
          </span>
        </div>
        <p>{rules[method]}</p>
      </Card>
    )
  const chart = (
    <div className={s.split}>
      <IntervalPlot result={current} step={k} compact={compact} />
      <Card title="Ход поиска">
        <Choice label="Метод" items={methods} index={method} set={select} />
        <Choice
          label="Точность ε"
          items={['10⁻²', '10⁻³', '10⁻⁴', '10⁻⁵', '10⁻⁶']}
          index={precision}
          set={(v) => {
            change(v)
            set(0)
          }}
        />
        <Stats
          items={[
            [
              k === last ? 'Результат' : 'Текущий отрезок',
              k === last ? 'x ≈ ' + fmt(current.x, 9) : '[' + fmt(a, 9) + ' ; ' + fmt(b, 9) + ']',
            ],
            ['Длина отрезка', fmt(b - a, 9)],
          ]}
        />
        <Steps key={method + '-' + precision} step={k} max={last} set={set} />
      </Card>
    </div>
  )
  if (compact) return <MethodPanel>{chart}</MethodPanel>
  return (
    <>
      <StudyFigure lab models={['minimum']} />
      {chart}
      <Card title="Сравнение методов" extra={<span>ε = {fmt(eps, 6)}</span>}>
        <p>
          Точка минимума x* — аргумент, при котором функция принимает наименьшее значение на отрезке. В
          таблице последняя колонка показывает расстояние от найденной точки до x*. За один шаг отрезок
          сужают один раз, но значений функции для этого может потребоваться несколько.
        </p>
        <Table
          head={['Метод', 'Шаги', 'Вызовы f', 'x', 'f(x)', '|x − x*|']}
          textColumns={[0]}
          active={method}
          rows={results.map((r, i) => [
            <Button onClick={() => select(i)}>{r.name}</Button>,
            r.steps.length - 1,
            r.calls,
            fmt(r.x, 9),
            fmt(r.y, 9),
            sci(r.error),
          ])}
        />
        <p>{rules[method]}</p>
      </Card>
      <Note title="Аналитическое решение.">
        Производная 12x³ − 37 строго возрастает и меняет знак на [0, 2]. Единственный минимум достигается
        при x* = ∛(37/12) ≈ {fmt(target, 9)}. Значение f(x*) ≈ {fmt(quartic(target), 9)}. Меньше всего
        вычислений функции потребовал метод Фибоначчи.
      </Note>
      <Card title={bookMode ? 'Шаги методов' : 'Все шаги выбранного метода'}>
        <p>
          Длина отрезка равна b − a. В первой строке стоят исходные границы 0 и 2. Каждая следующая
          строка показывает результат одного сужения. В последней строке указано найденное приближение.
        </p>
        <MethodTables names={methods} selected={method}>
          {(index) => (
            <Table
              active={bookMode ? undefined : k}
              head={['Шаг', 'a', 'b', 'Длина', 'Пробные точки']}
              rows={results[index].steps.map(({ bounds: [u, v], probes }, i) => [
                i,
                fmt(u, 9),
                fmt(v, 9),
                fmt(v - u, 9),
                probes.map((t) => fmt(t, 9)).join(' ; '),
              ])}
            />
          )}
        </MethodTables>
      </Card>
    </>
  )
}
function Ellipse() {
  const [a, A] = useState(3),
    [b, B] = useState(2)
  const u = a / Math.SQRT2,
    v = b / Math.SQRT2
  return (
    <>
      <div className={s.split}>
        <Card title="8.2. Касательная к эллипсу">
          <Plot
            label="Эллипс и треугольник наименьшей площади"
            lines={[
              {
                name: 'Эллипс',
                points: grid(0, 2 * Math.PI, 300).map((t) => [a * Math.cos(t), b * Math.sin(t)]),
              },
              {
                name: 'Касательная',
                points: [
                  [0, 2 * v],
                  [2 * u, 0],
                ],
                color: palette[2],
              },
            ]}
            marker={[u, v]}
            caption="M"
            yLabel="y"
          />
        </Card>
        <Card title="Полуоси">
          <Range min={1} max={8} step={0.1} value={a} set={A} label="a" />
          <Range min={1} max={8} step={0.1} value={b} set={B} label="b" />
          <Stats
            items={[
              ['Точка M', vector([u, v], 4)],
              ['Минимальная площадь', fmt(a * b)],
            ]}
          />
        </Card>
      </div>
      <Card title="Решение">
        <p>
          Полуоси a и b — расстояния от центра эллипса до его вершин по осям x и y. В точке M(u, v)
          касательная имеет вид ux/a² + vy/b² = 1. При uv ≠ 0 площадь треугольника S = a²b²/(2|uv|). На
          эллипсе 2|uv| ≤ ab, причём равенство достигается при u²/a² = v²/b² = 1/2.
        </p>
        <p className={s.formula}>M = (a/√2, b/√2),　x/a + y/b = √2,　Sₘᵢₙ = ab</p>
        <p>
          Здесь u и v — координаты точки касания, а x и y — координаты любой точки касательной. В первой
          четверти прямая отсекает на осях отрезки длиной a√2 и b√2. Половина их произведения даёт
          площадь. При a = 3 и b = 2 она равна 6 квадратным единицам. В других четвертях меняются знаки
          соответствующих координат и слагаемых.
        </p>
      </Card>
    </>
  )
}
export function Minimum() {
  return (
    <LabSections
      chapter={8}
      sections={{
        minimum: <OneVariable key="search" scheme={false} />,
        algorithms: bookMode ? (
          methods.map((name, i) => <OneVariable key={name} scheme initial={i} />)
        ) : (
          <OneVariable key="schemes" scheme />
        ),
        tangent: <Ellipse />,
      }}
    />
  )
}

// Линии уровня строим из представления f как суммы квадратов.
const contours: Curve[] = [-1.15, -0.65, -0.14, 0.5, 1.6, 3, 6, 11, 18].flatMap((c) => {
  const t = Math.sqrt(c + 81 / 64),
    r = Math.sqrt(t + 9 / 8),
    l = Math.sqrt(Math.max(0, 9 / 8 - t))
  return (
    l
      ? [
          [l, r],
          [-r, -l],
        ]
      : [[-r, r]]
  ).map(([a, b]) => {
    const xs = grid(a, b, 180),
      arc =
        (sign: number) =>
        (x: number): Point => [
          x,
          1.5 * x + sign * Math.sqrt(Math.max(0, c + 81 / 64 - (x * x - 9 / 8) ** 2)),
        ]
    return {
      name: '',
      points: [...xs.map(arc(1)), ...xs.reverse().map(arc(-1))],
      color: '#c5d5de',
      thin: true,
    }
  })
})
function TwoVariables() {
  const [view, setView] = useState(0)
  const target = useContext(GraphTarget)
  useLayoutEffect(() => {
    if (target === 'search') setView(0)
  }, [target])
  const { surface, choose, steps } = useSearchPath()
  const { results, chosen, step } = surface
  const r = results[chosen],
    point = r.path[step]
  const lines: Curve[] = results.map((m, i) => ({
    name: m.name,
    points: m.path.slice(0, i === chosen ? step + 1 : undefined).map(([x, y]) => [x, y]),
    dots: true,
    color: palette[[0, 2, 3][i]],
    thin: i !== chosen,
  }))
  const start = <span>Старт (−1, 3)</span>
  const projection = (
    <Plot
      label="Линии уровня и пути к минимумам"
      lines={[...contours, ...lines]}
      marker={[point[0], point[1]]}
      domain={[-2.25, 2.25]}
      limits={[-3.5, 3.65]}
      yLabel="y"
    />
  )
  return (
    <>
      <div className={s.split} data-surface={!bookMode && view === 0 ? 'search' : undefined}>
        <Card
          title={<span className={s.formula}>f(x, y) = x⁴ + y² − 3xy</span>}
          extra={
            bookMode ? (
              start
            ) : (
              <div className={views.screen}>
                <Tabs label="Вид графика" labels={['3D', '2D']} index={view} set={setView} />
              </div>
            )
          }
        >
          {!bookMode && view === 0 ? (
            <div>
              <div className={views.screen}>
                <OptimizationSurface {...surface} />
                <GraphLinks id="search" from="practice" />
              </div>
              <div className={views.forPrint}>{projection}</div>
            </div>
          ) : (
            projection
          )}
        </Card>
        <Card title="Траектория" extra={bookMode ? undefined : start}>
          <Choice
            label="Метод"
            items={results.map((m) => m.name)}
            index={chosen}
            set={choose}
          />
          <Stats
            items={[
              [<span>Координаты точки</span>, vector(point, 6)],
              ['Значение f', fmt(objective(point), 9)],
            ]}
          />
          <Steps {...steps} />
        </Card>
      </div>
      <Card title="Сравнение методов">
        <p>
          График функции двух переменных — поверхность z = f(x, y). Плоскость z = c задаёт горизонтальное
          сечение этой поверхности. Его проекция на плоскость xy — линия уровня f(x, y) = c. При −81/64
          &lt; c &lt; 0 сечение состоит из двух замкнутых кривых. При c = 0 они встречаются в седловой
          точке (0, 0, 0). При c &gt; 0 остаётся одна замкнутая кривая.
        </p>
        <p>
          Траектории методов соединяют последовательные приближения. В последнем столбце таблицы указана
          длина градиента — вектора первых частных производных. В стационарной точке она равна нулю.
        </p>
        <p>
          Для заданной функции ∇f = (4x³ − 3y, 2y − 3x). В точке (x, y) длину ‖∇f‖ находят как корень из
          суммы квадратов этих двух компонент. Малое значение указывает на близость к стационарности. Для
          проверки минимума отдельно исследуем значения функции.
        </p>
        <Table
          head={['Метод', 'Шаги', 'x', 'y', 'f(x, y)', '‖∇f‖']}
          textColumns={[0]}
          active={chosen}
          rows={results.map((m) => [
            m.name,
            m.path.length - 1,
            ...m.end.map((v) => fmt(v, 8)),
            fmt(m.value),
            sci(m.norm),
          ])}
        />
        <p>
          Метод Хука — Дживса и метод наискорейшего спуска приводят к минимуму в точке с положительными
          координатами. Метод Ньютона с регулировкой шага приводит ко второму минимуму, где обе
          координаты отрицательны.
        </p>
        <p>
          Метод Хука — Дживса сочетает пробы вдоль осей с движением по найденному направлению. В таблице
          указано число исследующих поисков, включая те, после которых шаг уменьшали. При наискорейшем
          спуске движутся против градиента, а в методе Ньютона направление находят из системы с матрицей
          вторых производных. У Хука — Дживса расчёт завершают, когда шаг пробы меньше 10⁻⁸. В двух
          других методах условие остановки имеет вид ‖∇f‖ &lt; 10⁻⁷.
        </p>
      </Card>
      <Card title="Аналитическое решение и шаги метода">
        <p className={s.formula}>f = (y − 3x/2)² + (x² − 9/8)² − 81/64</p>
        <p>
          Оба квадрата равны нулю, когда y = 3x/2 и x² = 9/8. Отсюда получаем точки ±(3√2/4, 9√2/8). Знак
          выбирают сразу для обеих координат. В этих точках f = −81/64. В начале координат определитель
          гессиана, то есть матрицы вторых производных, равен −9. Это седловая точка, в любой её
          окрестности значения функции бывают как больше, так и меньше нуля. Вдоль y = 0 функция не
          ограничена сверху.
        </p>
        <MethodTables names={results.map((m) => m.name)} selected={chosen}>
          {(method) => (
            <Table
              active={bookMode ? undefined : step}
              head={['Шаг', 'x', 'y', 'f']}
              rows={results[method].path.map((p, i) => [
                i,
                ...p.map((v) => fmt(v, 9)),
                fmt(objective(p), 10),
              ])}
            />
          )}
        </MethodTables>
      </Card>
    </>
  )
}
function Geometry() {
  const [Q, set] = useState(100)
  const { h, k, r, volume } = solid(Q)
  return (
    <Card title="9.2. Цилиндр с конусом">
      <p>
        При заданной площади всей внешней поверхности Q найдём наибольший объём. Учитываем одно
        основание, боковую поверхность цилиндра и поверхность конуса.
      </p>
      <Range label="Площадь Q" min={1} max={500} value={Q} set={set} />
      <Stats
        items={[
          ['Радиус r', fmt(r)],
          ['Цилиндр h', fmt(h)],
          ['Конус k', fmt(k)],
          ['Объём V', fmt(volume)],
        ]}
      />
      <p>
        Радиус r общий для обеих частей, h — высота цилиндра, k — высота конуса. Образующая конуса имеет
        длину √(r² + k²). При заданной площади Q размеры связаны равенством
      </p>
      <p className={s.formula}>Q = πr² + 2πrh + πr√(r² + k²)</p>
      <p>
        Пусть t = k/r — отношение высоты конуса к радиусу. Исключаем h из уравнения площади. В выражении
        V = Qr/2 − πr³B(t) нужно минимизировать B(t) = (1 + √(1 + t²))/2 − t/3. Производная обращается в
        нуль при t = 2/√5. Подставляем t и максимизируем объём по r.
      </p>
      <p className={s.formula}>r = √(Q / (π(3 + √5))),　h = r(1 + 1/√5),　k = 2r/√5,　Vₘₐₓ = Qr/3</p>
      <p>
        Если Q задана в квадратных сантиметрах, r, h и k получаются в сантиметрах, а объём V — в
        кубических сантиметрах. При увеличении Q в четыре раза линейные размеры удваиваются, а объём
        возрастает в восемь раз.
      </p>
    </Card>
  )
}
export function Search() {
  return (
    <LabSections
      chapter={9}
      sections={{
        paths: <TwoVariables />,
        geometry: <Geometry />,
      }}
    />
  )
}
