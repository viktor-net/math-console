import { useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { ArrowDown, ArrowUpLeft } from 'lucide-react'
import {
  Choice,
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
import { grid, type Point } from '../math/common.ts'
import { methods, minimize, quartic, target } from '../math/minimum.ts'
import { paths, objective, solid } from '../math/search.ts'
import s from '../Layout.module.css'

const rules = [
  'Сравниваем f(m − δ) и f(m + δ), где m — середина отрезка и δ = ε/10. Отбрасываем сторону с большим значением.',
  'Сравниваем центр и две четвертные точки. Сохраняем половину отрезка с наименьшим значением в центре.',
  'Пробные точки делят отрезок в отношении золотого сечения. При каждом сужении сохраняем одно из двух вычисленных значений.',
  'Находим первое N, для которого 2/Fₙ < ε. Берём доли Fₙ₋₂/Fₙ и Fₙ₋₁/Fₙ. После сужения уменьшаем N на единицу.',
]
function OneVariable({ scheme }: { scheme: boolean }) {
  const [method, pick] = useState(2),
    [precision, change] = useState(4),
    [k, set] = useState(1)
  const eps = 10 ** (-2 - precision)
  const results = methods.map((_, i) => minimize(i, eps)),
    current = results[method],
    last = current.steps.length - 1
  const {
    bounds: [a, b],
    probes,
  } = current.steps[k]
  function select(i: number) {
    pick(i)
    set(0)
  }
  if (scheme)
    return (
      <Card title="Схемы алгоритмов">
        <Tabs label="Алгоритм" labels={methods} index={method} set={select} />
        <div className={s.flow}>
          <span>Начало · [a, b] = [0, 2], ε = 10⁻⁶</span>
          <ArrowDown size={18} />
          <span>
            {
              [
                'm = (a + b)/2, u = m − δ, v = m + δ, δ = ε/10',
                'm = (a + b)/2, u = (a + m)/2, v = (m + b)/2',
                'q = (√5 − 1)/2, u = b − q(b − a), v = a + q(b − a)',
                'Выбираем N = 32, u = a + (b − a)Fₙ₋₂/Fₙ, v = a + (b − a)Fₙ₋₁/Fₙ',
              ][method]
            }
          </span>
          <ArrowDown size={18} />
          <span>
            {method === 1
              ? 'Где наименьшее значение функции?'
              : 'В какой точке значение функции меньше?'}
          </span>
          <ArrowDown size={18} />
          <span>
            {
              [
                'В u → [a, v] · В v → [u, b] · Равны → [u, v]',
                'В u → [a, m] · В m → [u, v] · В v → [m, b]',
                'В u → [a, v] · Иначе → [u, b]',
                'В u → [a, v] · Иначе → [u, b]. Затем N ← N − 1',
              ][method]
            }
          </span>
          <ArrowDown size={18} />
          <span>{['b − a ≤ 2ε', 'b − a ≤ ε', 'b − a ≤ ε', 'N = 3'][method]}?</span>
          <ArrowUpLeft size={18} />
          <span>
            Нет →{' '}
            {method === 3
              ? 'сохраняем одну пробу, вторую отражаем относительно середины'
              : 'повторяем сравнение на новом отрезке'}
          </span>
          <ArrowDown size={18} />
          <span>
            Да →{' '}
            {method < 2
              ? 'возвращаем середину'
              : method === 2
                ? 'возвращаем правую пробу'
                : 'возвращаем совпавшую пробу'}{' '}
            и f(x)
          </span>
        </div>
        <p>{rules[method]}</p>
      </Card>
    )
  return (
    <>
      <div className={s.split}>
        <Card
          title={<span className={s.formula}>f(x) = 3x⁴ − 37x + 13</span>}
          extra={<span>Отрезок [0, 2]</span>}
        >
          <Plot
            label="График целевой функции и отрезок поиска минимума"
            lines={[curve('Целевая функция', quartic, 0, 2)]}
            domain={[0, 2]}
            limits={[-32, 16]}
            band={[a, b]}
            points={probes.map((x) => [x, quartic(x)])}
            marker={[target, quartic(target)]}
            caption={'x* ≈ ' + fmt(target)}
            fill
          />
        </Card>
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
                k === last ? 'x ≈ ' + fmt(current.x, 9) : '[' + fmt(a, 7) + ' ; ' + fmt(b, 7) + ']',
              ],
            ]}
          />
          <Steps step={k} max={last} set={set} />
        </Card>
      </div>
      <Card title="Сравнение методов" extra={<span>ε = {fmt(eps, 6)}</span>}>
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
      <Card title="Все шаги выбранного метода">
        <Table
          active={k}
          head={['Шаг', 'a', 'b', 'Длина', 'Пробные точки']}
          rows={current.steps.map(({ bounds: [u, v], probes }, i) => [
            i,
            fmt(u, 9),
            fmt(v, 9),
            fmt(v - u, 9),
            probes.map((t) => fmt(t, 9)).join(' ; '),
          ])}
        />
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
          В точке M(u, v) касательная имеет вид ux/a² + vy/b² = 1. Площадь треугольника S = a²b²/(2|uv|).
          На эллипсе 2|uv| ≤ ab, причём равенство достигается при u²/a² = v²/b² = 1/2.
        </p>
        <p className={s.formula}>M = (a/√2, b/√2),　x/a + y/b = √2,　Sₘᵢₙ = ab</p>
        <p>
          Здесь выбрана первая четверть. В других четвертях меняются знаки соответствующих координат и
          слагаемых.
        </p>
      </Card>
    </>
  )
}
export function Minimum() {
  const [tab, set] = useState(0)
  return (
    <>
      <Tabs
        labels={['Поиск минимума', 'Схемы алгоритмов', 'Касательная к эллипсу']}
        index={tab}
        set={set}
      />
      {tab === 2 ? <Ellipse /> : <OneVariable key={tab} scheme={tab === 1} />}
    </>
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
  const [chosen, pick] = useState(2),
    [results] = useState(paths),
    [step, set] = useState(results[2].path.length - 1)
  const r = results[chosen],
    point = r.path[step]
  const lines: Curve[] = results.map((m, i) => ({
    name: m.name,
    points: m.path.slice(0, i === chosen ? step + 1 : undefined).map(([x, y]) => [x, y]),
    dots: true,
    color: palette[[0, 2, 3][i]],
    thin: i !== chosen,
  }))
  return (
    <>
      <div className={s.split}>
        <Card
          title={<span className={s.formula}>f(x, y) = x⁴ + y² − 3xy</span>}
          extra={<span>Старт (−1, 3)</span>}
        >
          <Plot
            label="Линии уровня и пути к минимумам"
            lines={[...contours, ...lines]}
            marker={[point[0], point[1]]}
            domain={[-2.25, 2.25]}
            limits={[-3.5, 3.65]}
            yLabel="y"
          />
        </Card>
        <Card title="Траектория">
          <Choice
            label="Метод"
            items={results.map((m) => m.name)}
            index={chosen}
            set={(i) => {
              pick(i)
              set(0)
            }}
          />
          <Stats
            items={[
              [<span>Координаты точки</span>, vector(point, 6)],
              ['Значение f', fmt(objective(point), 9)],
            ]}
          />
          <Steps step={step} max={r.path.length - 1} set={set} />
        </Card>
      </div>
      <Card title="Сравнение методов">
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
          Хук — Дживс и наискорейший спуск пришли к положительной точке, Ньютон с регулировкой шага — к
          отрицательной. У Хука — Дживса считаем исследующие поиски, включая уменьшения шага. Ньютон
          требует матрицу вторых производных.
        </p>
      </Card>
      <Card title="Аналитическое решение и шаги метода">
        <p className={s.formula}>f = (y − 3x/2)² + (x² − 9/8)² − 81/64</p>
        <p>
          Оба квадрата равны нулю в точках ±(3√2/4, 9√2/8). В них f = −81/64. В начале координат
          определитель Гессе равен −9, это седло. Вдоль y = 0 функция не ограничена сверху.
        </p>
        <Table
          active={step}
          head={['Шаг', 'x', 'y', 'f']}
          rows={r.path.map((p, i) => [i, ...p.map((v) => fmt(v, 9)), fmt(objective(p), 10)])}
        />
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
        Пусть t = k/r. Исключаем h из уравнения площади. В выражении V = Qr/2 − πr³B(t) нужно
        минимизировать B(t) = (1 + √(1 + t²))/2 − t/3. Производная обращается в нуль при t = 2/√5.
        Подставляем t и максимизируем объём по r.
      </p>
      <p className={s.formula}>r = √(Q / (π(3 + √5))),　h = r(1 + 1/√5),　k = 2r/√5,　Vₘₐₓ = Qr/3</p>
    </Card>
  )
}
export function Search() {
  const [tab, set] = useState(0)
  return (
    <>
      <Tabs labels={['Траектории методов', 'Цилиндр и конус']} index={tab} set={set} />
      {tab ? <Geometry /> : <TwoVariables />}
    </>
  )
}
