import { useState } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { fmt, Stats, Table, Tabs } from './Controls'
import { applicants, ratingIntervals, ratings } from './math/distributions.ts'
import s from './DistributionModels.module.css'

// Масштаб по горизонтали зависит от ширины страницы. По вертикали сохраняем размер подписей.
const baseline = 152
const y = (v: number, max: number) => baseline - (v / max) * 144

function Grid({ ticks, unit = '' }: { ticks: number[]; unit?: string }) {
  return ticks.map((t) => (
    <g key={t} transform={`translate(0 ${y(t, ticks[ticks.length - 1])})`}>
      <line x2="100%" stroke={t === 0 ? '#a9b8c3' : '#e4eaef'} />
      <text x={-8} y={4} textAnchor="end">
        {fmt(t)}
        {unit}
      </text>
    </g>
  ))
}

const examples = [99, 100, 101].map(applicants)
const percent = (v: number) => fmt(100 * v, 3) + ' %'
const compare = (v: number) => percent(v) + (v >= 0.9 ? ' ≥ ' : ' < ') + '90 %'
const xCount = (k: number) => ((k - 59.5) * 100) / 42 + '%'

export function ApplicantsModel() {
  const [index, select] = useState(1)
  const { n, probabilities, exact, approximate } = examples[index]
  return (
    <div className={s.model}>
      <p>
        Каждый абитуриент сдаёт экзамен с вероятностью 0,8 независимо от остальных. Нужно, чтобы с
        вероятностью не ниже 90 % экзамен сдали хотя бы 75 человек.
      </p>
      <div className={s.control}>
        Число абитуриентов
        <Tabs
          label="Число абитуриентов"
          labels={examples.map((r) => String(r.n))}
          index={index}
          set={select}
        />
      </div>
      <div className={s.legend}>
        <span>Сдали менее 75</span>
        <span>Сдали 75 и более</span>
      </div>
      <div className={s.plot}>
        <svg
          className={s.chart}
          role="img"
          aria-label={`Биномиальное распределение числа сдавших из ${n} абитуриентов. Вероятность набрать хотя бы 75 человек равна ${percent(exact)}.`}
        >
          <Grid ticks={[0, 2, 4, 6, 8, 10]} unit="%" />
          {probabilities.map(
            (p, k) =>
              k >= 60 && (
                <rect
                  key={k}
                  x={xCount(k - 0.42)}
                  y={y(p, 0.1)}
                  width="2%"
                  height={baseline - y(p, 0.1)}
                  fill={k < 75 ? 'var(--less)' : 'var(--blue)'}
                >
                  <title>{`P(X = ${k}) ≈ ${percent(p)}`}</title>
                </rect>
              ),
          )}
          <line
            x1={xCount(74.5)}
            x2={xCount(74.5)}
            y2={baseline}
            stroke="#b65619"
            strokeDasharray="4 3"
          />
          {[60, 65, 70, 75, 80, 85, 90, 95, 100].map((k) => (
            <text
              key={k}
              x={xCount(k)}
              y={baseline + 18}
              textAnchor="middle"
              className={k === 75 ? s.cutoff : k % 10 ? s.minor : undefined}
            >
              {k}
            </text>
          ))}
        </svg>
      </div>
      <p className={s.axis}>Число сдавших экзамен</p>
      <div aria-live="polite">
        <Stats
          items={[
            ['Биномиальное распределение', compare(exact)],
            ['Нормальное приближение', compare(approximate)],
          ]}
        />
      </div>
      <p>
        На графике показаны исходы от 60 сдавших. Каждый столбец показывает вероятность одного исхода.
        Сумма вероятностей от 75 до {n} равна <strong>{percent(exact)}</strong>. При переходе от 99 к 100
        абитуриентам она впервые превышает 90 %.
      </p>
      <p>
        В нормальном приближении из лекции без поправки на непрерывность порог достигается при n = 101.
        При n = 100 это приближение занижает вероятность до {percent(examples[1].approximate)}. По
        точному расчёту достаточно <strong>100 человек</strong>.
      </p>
    </div>
  )
}

const widths = [5, 10, 20] as const
const xScore = (score: number) => (score - 60) * 2.5 + '%'
type Groups = ReturnType<typeof ratingIntervals>

function RatingPlot({
  groups,
  active,
  select,
  polygon,
}: {
  groups: Groups
  active: number
  select: (score: number) => void
  polygon?: boolean
}) {
  const title = polygon ? 'Полигон частот' : 'Гистограмма частот'
  const max = Math.max(...groups.map((g) => g.count))
  const ticks = Array.from({ length: max + 1 }, (_, i) => (polygon ? i : (i * groups.length) / 40))
  const width = 100 / groups.length + '%'
  return (
    <div>
      <p className={s.axis}>
        {title} · {polygon ? 'nᵢ' : 'nᵢ / h'}
      </p>
      <div className={s.plot}>
        <svg className={s.chart} role="img" aria-label={title + ' по интервалам из таблицы'}>
          <Grid ticks={ticks} />
          {groups.map(({ a, b, count }, i) => {
            const center = xScore((a + b) / 2)
            const top = y(count, max)
            const next = groups[i + 1]
            const color = i === active ? 'var(--selected)' : 'var(--blue)'
            return polygon ? (
              <g key={a}>
                {next && (
                  <line
                    x1={center}
                    y1={top}
                    x2={xScore((next.a + next.b) / 2)}
                    y2={y(next.count, max)}
                    stroke="var(--blue)"
                    strokeWidth="2"
                  />
                )}
                <circle cx={center} cy={top} r={i === active ? 5 : 4} fill={color} stroke="white" />
              </g>
            ) : (
              <rect
                key={a}
                x={xScore(a)}
                y={top}
                width={width}
                height={baseline - top}
                fill={color}
                stroke="white"
              />
            )
          })}
          {[60, 70, 80, 90, 100].map((x) => (
            <text key={x} x={xScore(x)} y={baseline + 20} textAnchor="middle">
              {x}
            </text>
          ))}
          {groups.map(({ a, b, count }, i) => (
            <rect
              key={a}
              x={xScore(a)}
              width={width}
              height={baseline + 5}
              fill={i === active ? 'var(--selected)' : 'transparent'}
              fillOpacity="0.09"
              cursor="pointer"
              onClick={() => select(a)}
            >
              <title>{`[${a}; ${b}), nᵢ = ${count}`}</title>
            </rect>
          ))}
        </svg>
      </div>
    </div>
  )
}

export function RatingsModel() {
  const [index, setIndex] = useState(1)
  const [score, select] = useState(ratings[0])
  const width = widths[index]
  const groups = ratingIntervals(width)
  const active = Math.floor((score - 60) / width)
  const { a, b, count, density } = groups[active]
  const plot = { groups, active, select }
  return (
    <div className={s.model}>
      <p>
        Левая граница входит в интервал, правая исключается. Выбор столбца подсвечивает баллы этой
        группы.
      </p>
      <div className={s.scores} role="group" aria-label="Рейтинги студентов">
        {ratings.map((x) => (
          <Button key={x} aria-pressed={a <= x && x < b} onClick={() => select(x)}>
            {x}
          </Button>
        ))}
      </div>
      <div className={s.control}>
        Ширина интервала h в баллах
        <Tabs
          label="Ширина интервала в баллах"
          labels={widths.map(String)}
          index={index}
          set={setIndex}
        />
      </div>
      <div className={s.pair}>
        <RatingPlot {...plot} />
        <RatingPlot {...plot} polygon />
      </div>
      <p aria-live="polite">
        На интервале{' '}
        <strong>
          [{a}; {b})
        </strong>{' '}
        высота столбца равна {count} / {width} = {fmt(density)}. Площадь столбца равна частоте {count}, а
        площадь всей гистограммы равна 10. На полигоне этой группе соответствует точка (
        {fmt((a + b) / 2)}; {count}).
      </p>
      <div className={s.table}>
        <Table
          head={['Баллы', 'Частота', 'Плотность', 'Ожидалось']}
          active={active}
          rows={groups.map((r, i) => [
            <Button aria-pressed={active === i} onClick={() => select(r.a)}>
              [{r.a}; {r.b})
            </Button>,
            r.count,
            fmt(r.density),
            fmt(r.expected, 3),
          ])}
        />
      </div>
      <p>
        В последнем столбце указаны ожидаемые частоты для нормальной модели со средним 75,2 и дисперсией
        155,76. Для этого расчёта первый интервал продлевают до −∞, последний до +∞.
      </p>
      <p>
        <strong>Для проверки нормальности по критерию Пирсона данных мало.</strong> При десяти
        наблюдениях можно получить максимум две группы с ожидаемой частотой не менее пяти. После оценки
        среднего и дисперсии нужно хотя бы четыре группы, чтобы число степеней свободы было
        положительным.
      </p>
    </div>
  )
}
