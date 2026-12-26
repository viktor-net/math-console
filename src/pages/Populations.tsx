import { useState, useMemo } from 'react'
import { Card, Stats, Fold, Note, Range, Tabs, Table, Csv, fmt, vector } from '../Controls'
import { Plot, type Curve } from '../Plot'
import { competition, generations, predator } from '../math/populations.ts'
import s from '../Layout.module.css'

function Discrete({ mode }: { mode: number }) {
  const [value, set] = useState([0.5, 2, 2][mode]),
    [tail, zoom] = useState(0)
  const a = mode === 0 ? value : 0.5,
    b = mode === 1 ? value : 2,
    R = mode === 2 ? value : 2
  const { values, equilibrium, period, min, max } = generations(a, b, R)
  const start = tail ? 5900 : 1
  const series: Curve = {
    name: 'Численность N',
    points: values.slice(start, start + 101).map((v, i) => [i + start, v]),
    dots: mode === 1 && b > 4,
  }
  const regime =
    mode === 1 && b > 4
      ? period
        ? 'Период ' + period
        : 'Нет повтора до 32'
      : mode === 1 && b === 4
        ? 'Медленное затухание'
        : R > 2
          ? 'Затухающие колебания'
          : R === 1
            ? 'Спад к нулю'
            : 'Сходимость'
  const samples =
    mode === 0 ? [0.1, 0.5, 1, 10] : mode === 1 ? [2, 4, 5, 5.25, 5.5, 6, 10] : [1, 1.5, 2, 3, 4]
  return (
    <>
      <div className={s.split}>
        <Card
          title={<span className={s.formula}>Nₜ₊₁ = RNₜ / (1 + (aNₜ)ᵇ)</span>}
          extra={<Csv data={values.map((n, t) => [t, n])} labels={['t', 'N']} />}
        >
          <Plot
            label="Динамика численности"
            lines={[
              series,
              {
                name: 'Равновесие',
                points: [
                  [start, equilibrium],
                  [start + 100, equilibrium],
                ],
                dash: true,
              },
            ]}
            domain={[start, start + 100]}
            xLabel="t"
            yLabel="N"
          />
          <p className={s.hint}>
            Поколения {start}–{start + 100}. Начальное значение N₀ = 200 вынесено за пределы графика.
          </p>
        </Card>
        <Card title={'Опыт 11.' + (mode + 1)}>
          <Range
            min={mode === 2 ? 1 : 0.1}
            max={mode === 2 ? 4 : 10}
            step={mode === 1 ? 0.025 : 0.05}
            label={['Конкуренция a', 'Показатель b', 'Воспроизводство R'][mode]}
            value={value}
            set={set}
          />
          <Tabs labels={['Начало', 'Конец']} index={tail} set={zoom} label="Поколения" />
          <p className={s.hint}>
            a = {fmt(a)}, b = {fmt(b)}, R = {fmt(R)}
          </p>
          <Stats
            items={[
              ['Равновесие', fmt(equilibrium)],
              ['N₁₀₀', fmt(values[100])],
              ['Последние 1000 значений', fmt(min, 5) + ' … ' + fmt(max, 5)],
            ]}
          />
          <strong>{regime}</strong>
        </Card>
      </div>
      <Note title="Вывод.">
        {
          [
            'При b = R = 2 равновесие N* = 1/a. Чем сильнее конкуренция, тем меньше предельная численность.',
            'При b = 4 производная в равновесии равна −1. Далее возникают циклы с удвоением периода. Проверяем повторы до 32 поколений с допуском 10⁻⁸. Отсутствие повтора само по себе не доказывает хаос.',
            'При R = 1 численность убывает до нуля. При R > 1 предел равен 2√(R − 1). Если R > 2, знак отклонения возле равновесия чередуется.',
          ][mode]
        }
      </Note>
      <Fold title="Сравнение параметров">
        <Table
          head={['abR'[mode], 'N₁', 'N₁₀₀', 'Мин. в конце', 'Макс. в конце', 'Повтор']}
          rows={samples.map((v) => {
            const r = generations(mode === 0 ? v : a, mode === 1 ? v : b, mode === 2 ? v : R)
            return [
              fmt(v),
              fmt(r.values[1]),
              fmt(r.values[100]),
              fmt(r.min),
              fmt(r.max),
              r.period || '—',
            ]
          })}
        />
      </Fold>
    </>
  )
}
function Curves({ path, names }: { path: number[][]; names: string[] }) {
  // Для длинных периодов оставляем в каждом блоке минимум и максимум, чтобы не потерять пики.
  const stride = Math.ceil(path.length / 850)
  const lines: Curve[] = names.map((name, i) => {
    const col = i + 1,
      points: Curve['points'] = []
    for (let j = 0; j < path.length; j += stride) {
      const slice = path.slice(j, j + stride)
      const lo = slice.reduce((a, b) => (b[col] < a[col] ? b : a)),
        hi = slice.reduce((a, b) => (b[col] > a[col] ? b : a))
      for (const row of lo === hi ? [lo] : lo[0] < hi[0] ? [lo, hi] : [hi, lo])
        points.push([row[0], row[col]])
    }
    return { name, points }
  })
  return (
    <Plot
      label="Изменение двух популяций во времени"
      lines={lines}
      domain={[0, path.at(-1)![0]]}
      xLabel="t"
      yLabel={names[0]}
    />
  )
}
function Competition() {
  const [u, U] = useState(0.5),
    [v, V] = useState(0.3),
    [x, X] = useState(200),
    [y, Y] = useState(100)
  const { path, limit } = competition(u, v, x, y)
  return (
    <>
      <div className={s.split}>
        <Card
          title="11.4. Межвидовая конкуренция"
          extra={<Csv data={path} labels={['t', 'N1', 'N2']} />}
        >
          <Curves path={path} names={['Первый вид', 'Второй вид']} />
          <Stats
            items={[
              [<span>При t = 50</span>, vector(path.at(-1)!.slice(1), 4)],
              ['Предел', vector(limit, 4)],
            ]}
          />
        </Card>
        <Card title="Параметры">
          <Range min={0.1} max={0.9} step={0.05} label="Коэффициент α₁₂" value={u} set={U} />
          <Range min={0.1} max={0.9} step={0.05} label="Коэффициент α₂₁" value={v} set={V} />
          <Range min={100} max={200} label="Начальное N₁" value={x} set={X} />
          <Range min={100} max={200} label="Начальное N₂" value={y} set={Y} />
        </Card>
      </div>
      <Card title={u < 0.75 ? 'Виды сосуществуют' : 'Первый вид вытесняется'}>
        <p className={s.formula}>
          N₁′ = 1,5N₁ [1 − (N₁ + α₁₂N₂)/150]
          <br />
          N₂′ = 2N₂ [1 − (N₂ + α₂₁N₁)/200]
        </p>
        <p>
          Порог α₁₂ = 150/200 = 0,75. При меньших значениях обе равновесные численности положительны. На
          самом пороге первый вид исчезает особенно медленно. Начальные значения влияют на переходный
          процесс. Численное решение получено методом Рунге — Кутты четвёртого порядка с шагом 0,02.
        </p>
      </Card>
    </>
  )
}
function Predator() {
  const [q, Q] = useState(1.5),
    [f, F] = useState(0.2)
  const r = useMemo(() => predator(q, f), [q, f])
  return (
    <>
      <div className={s.split}>
        <Card title="11.5. Хищник и жертва" extra={<Csv data={r.path} labels={['t', 'N', 'C']} />}>
          <Curves path={r.path} names={['Жертвы', 'Хищники']} />
        </Card>
        <Card title="Параметры">
          <Range min={0.1} max={2} step={0.1} label="Смертность q" value={q} set={Q} />
          <Range min={0.1} max={2} step={0.1} label="Коэффициент f" value={f} set={F} />
          <Stats
            items={[
              ['Период', fmt(r.period)],
              ['Среднее N', fmt(r.mean)],
              ['Среднее C', '4'],
              ['log₁₀(min N)', fmt(r.logMin, 5)],
            ]}
          />
        </Card>
      </div>
      <Card title="Периодические колебания">
        <p className={s.formula}>N′ = N (2 − 0,5C),　C′ = C (0,5fN − q),　N₀ = 150,　C₀ = 5</p>
        <p>
          За полный цикл среднее число жертв равно 2q/f, а хищников — 4. При увеличении q среднее N
          растёт, при увеличении f уменьшается. Очень малые положительные значения на графике выглядят
          как ноль.
        </p>
        <p>
          Для расчёта берём x = ln(N/N*), y = ln(C/4). Интегрируем методом Рунге — Кутты с переменным
          шагом. Период оцениваем по трём пересечениям x = 0 снизу вверх. Максимальное изменение
          интеграла H = q(eˣ − x − 1) + 2(eʸ − y − 1) составило {fmt(r.drift)}.
        </p>
      </Card>
    </>
  )
}
export function Populations() {
  const [tab, set] = useState(0)
  return (
    <>
      <Tabs
        labels={['Параметр a', 'Параметр b', 'Параметр R', 'Конкуренция', 'Хищник и жертва']}
        index={tab}
        set={set}
      />
      {tab < 3 ? <Discrete key={tab} mode={tab} /> : tab === 3 ? <Competition /> : <Predator />}
    </>
  )
}
