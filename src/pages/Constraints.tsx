import { useState } from 'react'
import { Card, Choice, Table, Tabs, Note, Stats, Steps, fmt, sci, vector } from '../Controls'
import { Plot, type Curve } from '../Plot'
import { patterns, stated, waste, cutting, direct, cost, penalties } from '../math/constraints.ts'
import s from '../Layout.module.css'

function Cutting() {
  const [mode, set] = useState(0),
    r = cutting(mode === 1)
  return (
    <>
      <Card title="10.1. Раскрой листов длиной 184 см">
        <p>
          Заказ состоит из 90 деталей по 45 см, 96 по 50 см, 88 по 65 см и 56 по 85 см. Подбираем целые
          количества листов каждого способа. Требуется точно выполнить заказ и минимизировать отходы.
        </p>
        <Tabs
          labels={['По длине деталей', 'По таблице задания']}
          index={mode}
          set={set}
          label="Расчёт отходов"
        />
        <Stats
          items={[
            ['Листов', r.sheets],
            ['Минимум по модели', r.lower + ' см'],
            ['Фактический остаток', r.actual + ' см'],
            ['Выпуск', vector(r.made)],
          ]}
        />
        <Table
          head={['Способ', '45 см', '50 см', '65 см', '85 см', 'Остаток, см', 'Листов']}
          rows={r.plan.map((n, i) => [
            i + 1,
            ...patterns.map((row) => row[i]),
            (mode ? stated : waste)[i],
            n ? <strong>{n}</strong> : '—',
          ])}
        />
      </Card>
      <Note title="Расхождение в способе 13.">
        После двух деталей по 50 см остаётся 84 см. В таблице задания указано 14 см. При выборе таблицы
        оптимальный план задействует этот способ один раз и занижает отходы на 70 см.
      </Note>
      <Card title="Почему этот план оптимален">
        <p>
          Полезная длина заказа равна 19 330 см. Один лист даёт не более 180 см, поэтому требуется не
          меньше 108 листов. Потери по длине не меньше 108 · 184 − 19 330 = 542 см.
        </p>
        <p>
          По таблице при n₁₃ ≥ 1 берём веса (1, −4, 4, 7). Если из отходов каждого способа вычесть
          скалярное произведение весов на выпуск, все разности неотрицательны, а последняя равна 22.
          Значит, W ≥ 450 + 22n₁₃ ≥ 472 см. В обоих случаях найден план, достигающий нижней границы.
        </p>
      </Card>
    </>
  )
}
const solutions = direct()
function Direct() {
  const [i, pick] = useState(1),
    [step, set] = useState(0)
  const r = solutions[i],
    point = r.path[step]
  const line: Curve = {
    name: 'Отклонение от минимума',
    points: r.path.map((x, j) => [j, Math.log10(Math.max(1e-15, Math.abs(cost(x) - 41 / 6)))]),
  }
  return (
    <>
      <div className={s.split}>
        <Card title="10.2. Прямые методы" extra={<span>log₁₀ |f − f*|</span>}>
          <p className={s.formula}>f = x² + 2y² + 2z² + 1,　S ≥ 3,　T ≥ 5</p>
          <Plot
            label="Изменение ошибки по шагам"
            lines={[line]}
            marker={line.points[step]}
            xLabel="k"
            yLabel="log₁₀"
            fill
          />
        </Card>
        <Card title="Ход расчёта">
          <Choice
            label="Метод"
            items={solutions.map((m) => m.name)}
            index={i}
            set={(j) => {
              pick(j)
              set(0)
            }}
          />
          <Stats
            items={[
              [i ? 'Точка' : 'Центр комплекса', vector(point, 5)],
              ['f', fmt(cost(point), 9)],
            ]}
          />
          <Steps step={step} max={r.path.length - 1} set={set} />
        </Card>
      </div>
      <Card title="Результаты">
        <Table
          active={i}
          head={['Метод', 'Шаги', 'x', 'y', 'z', 'f']}
          textColumns={[0]}
          rows={solutions.map((m) => [
            m.name,
            m.path.length - 1,
            ...m.x.map((v) => fmt(v, 7)),
            fmt(m.value, 9),
          ])}
        />
        <p>
          Начальная точка (3, 1, 1). У Бокса считаем замены вершин, у проекции — шаги, у возможных
          направлений — циклы. При S = 3 и T = 5 получаем f = 24y² − 4y + 7. В точке (13/6, 1/12, 3/4)
          градиент равен (5∇S + 4∇T)/3. Строгая выпуклость гарантирует единственный минимум 41/6.
        </p>
        <p className={s.hint}>На графике для нулевой ошибки используется нижний предел 10⁻¹⁵.</p>
      </Card>
    </>
  )
}

function Penalty({ inside }: { inside: boolean }) {
  const log = penalties(inside),
    last = log.at(-1)!
  return (
    <>
      <Card title={inside ? '10.3. Логарифмический барьер' : '10.4. Внешний штраф'}>
        <p className={s.formula}>
          {inside
            ? 'f = 3x² + 2y² + 2z² + 10,　S ≥ 3,　T ≤ 5'
            : 'f = x² + 2y² + 2z² + 1,　S ≥ 3,　T = 5'}
        </p>
        <p className={s.formula}>
          {inside ? 'Φ = f − μ [ln(S − 3) + ln(5 − T)]' : 'Φ = f + (r/2) [max(0, 3 − S)² + (T − 5)²]'}
        </p>
        <Stats
          items={[
            [<span>Точка минимума</span>, vector(last.x, 6)],
            ['f', fmt(last.value, 9)],
            [inside ? 'Запас' : 'Невязка', sci(last.gap)],
          ]}
        />
        <Table
          head={[inside ? 'μ' : 'r', 'x', 'y', 'z', 'f', inside ? 'Запас' : 'Невязка']}
          active={log.length - 1}
          rows={log.map((r) => [
            fmt(r.param),
            ...r.x.map((v) => fmt(v, 9)),
            fmt(r.value, 10),
            sci(r.gap),
          ])}
        />
        <p>
          {inside
            ? 'Начинаем с (1, 1, 2). Уменьшая μ, приближаемся к S = 3 изнутри. Из неравенства Коши получаем f ≥ 10 + 3S²/4 ≥ 16,75. Равенство достигается в точке (3/4, 9/8, 9/8).'
            : 'При малом r точка может нарушать ограничения, поэтому f оказывается ниже допустимого минимума. При росте r невязка стремится к нулю. Минимум из задания 10.2 удовлетворяет T = 5, значит, он сохраняется.'}
        </p>
        <p className={s.hint}>
          Остановка при одновременном выполнении |Δf| &lt; 5·10⁻⁸ и ‖Δx‖ &lt; 10⁻⁸.
        </p>
      </Card>
    </>
  )
}
export function Constraints() {
  const [tab, set] = useState(0)
  return (
    <>
      <Tabs
        labels={['Раскрой', 'Прямые методы', 'Внутренний штраф', 'Внешний штраф']}
        index={tab}
        set={set}
      />
      {tab > 0 && <p className={s.formula}>S = x + y + z,　T = 2x − y + z</p>}
      {tab === 0 ? <Cutting /> : tab === 1 ? <Direct /> : <Penalty inside={tab === 2} />}
    </>
  )
}
