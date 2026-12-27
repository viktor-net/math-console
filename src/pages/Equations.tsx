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
import { range } from '../math/common.ts'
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
import { root, F } from '../math/roots.ts'
import { StudyFigure } from '../StudyFigure'
import { taylorStudy } from '../surface/methods.ts'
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
function Iterations() {
  const [k, set] = useState(1),
    [p, precision] = useState(2)
  const eps = 10 ** (-4 - 2 * p),
    logs = [iterate(false, eps), iterate(true, eps)],
    names = ['Якоби', 'Гаусс — Зейдель']
  const lines = logs.map((log, i): Curve => ({
    name: names[i],
    points: log.map((r, j) => [j, Math.log10(Math.max(1e-16, r.res))]),
    dots: true,
  }))
  return (
    <>
      <div className={s.split}>
        <Card title="Убывание невязки" extra={<span>log₁₀ ‖Ax − b‖∞ по шагам</span>}>
          <Plot
            label="Сходимость итерационных методов"
            lines={lines}
            domain={[0, logs[0].length - 1]}
            xLabel="k"
            yLabel="log₁₀"
          />
          <p className={s.hint}>
            По горизонтали отложен номер шага k. Ордината −6 означает, что наибольшее отклонение левой
            части уравнения от правой равно 10⁻⁶.
          </p>
        </Card>
        <Card title="Параметры">
          <Choice
            label="Точность ε"
            items={['10⁻⁴', '10⁻⁶', '10⁻⁸', '10⁻¹⁰']}
            index={p}
            set={precision}
          />
          {!bookMode && <Choice label="Таблица шагов" items={names} index={k} set={set} />}
          <Stats items={logs.map((l, i) => [names[i], l.length - 1 + ' шаг.'])} />
        </Card>
      </div>
      <Card title={bookMode ? 'Таблицы шагов' : names[k]}>
        <p>
          В методе Якоби все координаты нового приближения вычисляют по предыдущему. В методе Гаусса —
          Зейделя каждую обновлённую координату сразу используют при вычислении следующих. Для сходимости
          преобразуем систему к виду Cx = u со строгим диагональным преобладанием. В каждой строке модуль
          диагонального элемента больше суммы модулей остальных коэффициентов.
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
      sections={[
        ['Метод Гаусса', <Gauss />],
        ['Итерационные методы', <Iterations />],
        ['Спектр матрицы', <Eigen />],
      ]}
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
function Series({ trig }: { trig: boolean }) {
  const [wide, set] = useState(trig ? 1 : 0),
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
  const lines = [curve('F(x)', original, -b, b)]
  family.forEach((v, i) => {
    if (choice ? i !== choice - 1 : !trig && (i === 2 || i === 4)) return
    const name = !choice && !trig && (i === 1 || i === 3) ? v.name + ' = ' + family[i + 1].name : v.name
    lines.push({ ...curve(name, v.f, -b, b, palette[i + 1]), dash: true })
  })
  const item = family[choice ? choice - 1 : 5]
  const degree = choice ? choice - 1 : 5
  const study = useMemo(() => (trig ? undefined : taylorStudy(degree, b)), [trig, degree, b])
  return (
    <>
      <div className={s.split}>
        <Card
          title={<span className={s.formula}>F(x) = 3 + x + sin(3x)</span>}
          extra={<span>{wide ? '[−π, π]' : '[−1, 1]'}</span>}
        >
          <Plot label="Функция и приближения" lines={lines} domain={[-b, b]} />
        </Card>
        <Card title={trig ? 'Ряд Фурье' : 'Ряд Тейлора'}>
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
      {study && <StudyFigure lab models={['taylor']} overrides={{ taylor: study }} />}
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
            ]}
            domain={[0, 2]}
          />
        </Card>
        <Card title={useNewton ? 'Метод Ньютона' : 'Метод Лагранжа'}>
          <Choice
            label="Функция"
            items={['f(x) = x sin(x²)', 'g(x) = (3x⁵ + 1)/(2x + 3)']}
            index={i}
            set={choose}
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
      sections={[
        ['Тейлор', <Series key="taylor" trig={false} />],
        ['Фурье', <Series key="fourier" trig />],
        ['Лагранж', <Interpolation key="lagrange" useNewton={false} />],
        ['Ньютон', <Interpolation key="newton" useNewton />],
      ]}
    />
  )
}

export function Roots() {
  const [index, select] = useState(0),
    [mode, choose] = useState(0),
    [detail, zoom] = useState(0)
  const roots = range(6).map((i) => root(i))
  const { a, b, reference, results } = roots[index]
  const edge = Math.ceil(reference) + 0.5
  const [lo, hi] = detail ? [a, b] : [-edge, edge]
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
          <Range min={1} max={6} label="Пара корней" value={index + 1} set={(i) => select(i - 1)} />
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
        {!bookMode && (
          <Tabs labels={results.map((r) => r.name)} label="Метод" index={mode} set={choose} />
        )}
        <MethodTables names={results.map((r) => r.name)} selected={mode}>
          {(method) => (
            <Table
              head={['k', 'xₖ', 'F(xₖ)', '|xₖ − x*|']}
              rows={results[method].history.map((v, j) => [
                j,
                fmt(v, 10),
                fmt(F(v), 9),
                sci(Math.abs(v - reference)),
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
