import { useState } from 'react'
import {
  Analogy,
  Answer,
  Compare,
  Def,
  Erratum,
  Example,
  Extra,
  Note,
  PageHeader,
  Section,
  Steps,
  Sub,
  Task,
  Thesis,
  Thm,
  Warn,
} from '../components/Blocks'
import { Plot } from '../components/Plot'
import { M, MB, tex } from '../components/Tex'
import s from './Page.module.css'

const states = ['☀ Ясно', '☁ Облачно', '🌧 Дождь']
const P = [
  [0.7, 0.2, 0.1],
  [0.3, 0.4, 0.3],
  [0.2, 0.4, 0.4],
]

function MarkovDemo() {
  const [dist, setDist] = useState([1, 0, 0])
  const [k, setK] = useState(0)
  const step = () => {
    setDist((d) => P[0].map((_, j) => d.reduce((acc, di, i) => acc + di * P[i][j], 0)))
    setK((v) => v + 1)
  }
  const reset = (i: number) => {
    setDist(states.map((_, j) => (j === i ? 1 : 0)))
    setK(0)
  }
  return (
    <div className={s.markov}>
      <div>
        <p>
          <b>Матрица переходов</b> <M>{tex`P=(p_{ij})`}</M>, строка — «откуда», столбец — «куда»:
        </p>
        <table className={s.labeledNumbers}>
          <thead>
            <tr>
              <th />
              {states.map((st) => (
                <th key={st}>{st}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {P.map((row, i) => (
              <tr key={i}>
                <th>{states[i]}</th>
                {row.map((v, j) => (
                  <td key={j}>{v.toFixed(1)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.rungGives}>Сумма каждой строки = 1.</p>
      </div>
      <div>
        <p>
          <b>Распределение на шаге k = {k}</b>{' '}
          <M>{tex`p^{(k+1)}=p^{(k)}P`}</M>:
        </p>
        <div className={s.distBars}>
          {dist.map((v, i) => (
            <div key={i} className={s.distRow}>
              <span>{states[i].split(' ')[0]}</span>
              <div className={s.distTrack}>
                <div className={s.distFill} style={{ width: `${v * 100}%` }} />
              </div>
              <span>{v.toFixed(4)}</span>
            </div>
          ))}
        </div>
        <div className={s.btnRow}>
          <button className={s.btn} onClick={step}>
            Шаг →
          </button>
          {states.map((st, i) => (
            <button key={st} className={s.btn} onClick={() => reset(i)}>
              старт: {st.split(' ')[0]}
            </button>
          ))}
        </div>
        <p className={s.rungGives}>
          Понажимайте «Шаг»: с любого старта распределение сходится к одному и тому же стационарному{' '}
          <M>{tex`\pi=\pi P`}</M> = (6/13; 4/13; 3/13) ≈ (0,462; 0,308; 0,231). Цепь «забывает» начальное
          состояние.
        </p>
      </div>
    </div>
  )
}

const normal = Array.from({ length: 121 }, (_, i) => {
  const x = -3 + i * 0.05
  return [x, Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI)] as [number, number]
})

export default function L3Probability() {
  return (
    <>
      <PageHeader
        kicker="Занятие 3 · Раздел 1 программы"
        title="Элементы теории вероятностей и случайные процессы"
        color="var(--s1)"
        lead={
          <>
            Теория вероятностей — это теория множеств (Л1), где у каждого подмножества исходов есть «вес» от 0
            до 1. Если представить все исходы эксперимента как <b>таблицу</b>, то событие — это{' '}
            <code>WHERE</code>-условие, а вероятность — доля строк, которые ему удовлетворяют.
          </>
        }
      />

      <Section title="1 События">
        <Def title="Испытание, событие, элементарный исход">
          <p>
            <b>Испытание</b> — осуществление опыта/наблюдения; его результат — <b>событие</b>. Конкретный
            неделимый результат — <b>элементарное событие (исход)</b>; множество всех исходов — пространство{' '}
            <M>{tex`\Omega`}</M>. <b>Сложное событие</b> — подмножество <M>{tex`\Omega`}</M>; оно наступает, если
            произошёл один из входящих в него исходов.
          </p>
        </Def>
        <table>
          <thead>
            <tr>
              <th>Термин</th>
              <th>Смысл</th>
              <th>Как множество</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>достоверное</td>
              <td>происходит всегда</td>
              <td>
                <M>{tex`\Omega`}</M>
              </td>
            </tr>
            <tr>
              <td>невозможное</td>
              <td>никогда не происходит</td>
              <td>
                <M>{tex`\varnothing`}</M>
              </td>
            </tr>
            <tr>
              <td>случайное</td>
              <td>может произойти, а может нет</td>
              <td>
                <M>{tex`\varnothing\ne A\subsetneq\Omega`}</M>
              </td>
            </tr>
            <tr>
              <td>несовместные A, B</td>
              <td>не могут произойти вместе</td>
              <td>
                <M>{tex`AB=\varnothing`}</M>
              </td>
            </tr>
            <tr>
              <td>противоположные</td>
              <td>несовместны и образуют полную группу</td>
              <td>
                <M>{tex`\overline A=\Omega\setminus A`}</M>
              </td>
            </tr>
            <tr>
              <td>полная группа</td>
              <td>в испытании обязательно наступит одно из них</td>
              <td>
                <M>{tex`A_1\cup\dots\cup A_n=\Omega`}</M>
              </td>
            </tr>
            <tr>
              <td>гипотезы</td>
              <td>попарно несовместные события, образующие полную группу</td>
              <td>разбиение <M>{tex`\Omega`}</M></td>
            </tr>
          </tbody>
        </table>
        <Def title="Операции над событиями">
          <MB>{tex`A+B\ (\text{хотя бы одно}),\qquad AB\ (\text{оба}),\qquad A-B\ (A,\text{ но не }B),\qquad \overline A\ (\text{не }A).`}</MB>
          <p>
            Это в точности <M>{tex`\cup,\ \cap,\ \setminus`}</M> и дополнение из Л1, только в «вероятностных»
            обозначениях.
          </p>
        </Def>
        <Compare
          leftTitle="Несовместные"
          left={
            <p>
              Не могут произойти <b>одновременно</b>: <M>{tex`P(AB)=0`}</M>. Свойство самих событий (день/ночь).
            </p>
          }
          rightTitle="Независимые"
          right={
            <p>
              Наступление одного <b>не меняет вероятность</b> другого: <M>{tex`P(AB)=P(A)P(B)`}</M>. Несовместные
              события с ненулевыми вероятностями всегда <b>зависимы</b>: если A произошло, B уже невозможно.
            </p>
          }
        />
        <Analogy
          title="Ω — таблица, событие — WHERE"
          csharp={`// Ω: два броска кубика = 36 равновозможных исходов
var omega = Enumerable.Range(1, 6)
    .SelectMany(d1 => Enumerable.Range(1, 6), (d1, d2) => (d1, d2));

Func<(int d1, int d2), bool> A = o => o.d1 + o.d2 == 7;    // сумма = 7
Func<(int d1, int d2), bool> B = o => o.d1 == 6;           // на первом шестёрка

double Prob(Func<(int, int), bool> e) => omega.Count(e) / (double)omega.Count();

Prob(A);                         // 6/36 — классическая вероятность
Prob(o => A(o) && B(o));         // P(AB)  — пересечение = &&
Prob(o => A(o) || B(o));         // P(A+B) — объединение = ||`}
          sql={`-- Ω как таблица
CREATE TEMP TABLE omega AS
SELECT d1, d2 FROM generate_series(1,6) d1 CROSS JOIN generate_series(1,6) d2;

SELECT avg((d1 + d2 = 7)::int)                 AS p_a,      -- P(A) = m/n
       avg((d1 + d2 = 7 AND d1 = 6)::int)      AS p_ab,     -- P(AB)
       avg((d1 + d2 = 7 OR  d1 = 6)::int)      AS p_a_or_b  -- P(A+B)
FROM omega;`}
        />
      </Section>

      <Section title="2 Три определения вероятности">
        <Def title="Классическое">
          <MB>{tex`P(A)=\frac{m}{n},`}</MB>
          <p>
            <M>{tex`m`}</M> — число благоприятствующих исходов, <M>{tex`n`}</M> — число всех равновозможных
            исходов.
          </p>
        </Def>
        <Erratum>В лекции после слов «к общему числу n всех элементарных исходов:» сама формула пропущена.</Erratum>
        <Def title="Статистическое">
          <MB>{tex`P^*(A)=\frac{m^*}{n^*}\ (\text{относительная частота}),\qquad \lim_{n^*\to\infty}P^*(A)=P(A).`}</MB>
        </Def>
        <Def title="Геометрическое">
          <MB>{tex`P(A)=\frac{\operatorname{mes}(A)}{\operatorname{mes}(G)}`}</MB>
          <p>отношение длин / площадей / объёмов области события и всей области исходов.</p>
        </Def>
        <Thesis>
          Классическое — для конечного числа равновозможных исходов; геометрическое — для «бесконечно многих
          равновозможных точек» (бросаем точку в фигуру); статистическое — связь теории с экспериментом
          (метод Монте-Карло).
        </Thesis>
      </Section>

      <Section title="3 Теоремы сложения и умножения">
        <Thm title="Основные формулы">
          <MB>{tex`\begin{aligned}
&P(A+B)=P(A)+P(B) &&\text{A, B несовместны}\\
&P(A+B)=P(A)+P(B)-P(AB) &&\text{в общем случае}\\
&P(A)+P(\overline A)=1\\
&P(AB)=P(A)\,P(B) &&\text{A, B независимы}\\
&P(AB)=P(A)\,P(B\mid A) &&\text{в общем случае}\\
&P(A_1+\dots+A_n)=1-q_1q_2\cdots q_n,\ \ q_i=1-P(A_i) &&\text{хотя бы одно из независимых}
\end{aligned}`}</MB>
        </Thm>
        <Def title="Условная вероятность">
          <MB>{tex`P(B\mid A)=\frac{P(AB)}{P(A)},\qquad P(A)>0`}</MB>
          <p>
            Вероятность <M>{tex`B`}</M>, вычисленная в предположении, что <M>{tex`A`}</M> уже произошло (в лекции
            пишется <M>{tex`P(B/A)`}</M>).
          </p>
        </Def>
        <Thm title="Формула полной вероятности и формула Байеса">
          <p>
            Пусть <M>{tex`B_1,\dots,B_n`}</M> — гипотезы (полная группа несовместных событий). Тогда
          </p>
          <MB>{tex`P(A)=\sum_{i=1}^{n}P(B_i)\,P(A\mid B_i),\qquad P(B_i\mid A)=\frac{P(B_i)\,P(A\mid B_i)}{P(A)}.`}</MB>
          <p>
            Байес <b>переоценивает</b> вероятности гипотез после того, как событие <M>{tex`A`}</M> произошло:
            априорная <M>{tex`P(B_i)`}</M> → апостериорная <M>{tex`P(B_i\mid A)`}</M>.
          </p>
        </Thm>
        <Analogy
          title="Условная вероятность = сначала WHERE, потом доля"
          csharp={`// P(A | B): ограничиваем Ω исходами, где B произошло, и считаем долю A
double Cond(Func<(int,int),bool> a, Func<(int,int),bool> b)
{
    var onlyB = omega.Where(b).ToList();
    return onlyB.Count(a) / (double)onlyB.Count;
}
Cond(A, B);   // P(сумма 7 | первый = 6) = 1/6`}
          sql={`-- P(A | B) = P(AB) / P(B): фильтр WHERE B — это «сужение Ω»
SELECT avg((d1 + d2 = 7)::int) AS p_a_given_b
FROM omega
WHERE d1 = 6;

-- формула полной вероятности = взвешенное среднее по группам гипотез
SELECT sum(p_h * p_a_given_h) FROM hypotheses;`}
        />
        <Erratum>
          В лекции в цепочке умножения последний множитель — <M>{tex`P(A_k/A_1\cdots A_k)`}</M>; правильно{' '}
          <M>{tex`P(A_k\mid A_1\cdots A_{k-1})`}</M>.
        </Erratum>
      </Section>

      <Section title="4 Случайные величины">
        <Def title="Случайная величина">
          <p>
            Величина, которая в результате испытания примет одно и только одно числовое значение, заранее
            непредсказуемое. Формально — функция <M>{tex`X:\Omega\to\mathbb{R}`}</M>. <b>Дискретная</b> —
            принимает изолированные значения (конечное или счётное число); <b>непрерывная</b> — все значения
            из промежутка.
          </p>
        </Def>
        <Def title="Закон распределения дискретной СВ">
          <table className={s.labeledNumbers}>
            <tbody>
              <tr>
                <th>
                  <M>{tex`X`}</M>
                </th>
                <td>
                  <M>{tex`x_1`}</M>
                </td>
                <td>
                  <M>{tex`x_2`}</M>
                </td>
                <td>…</td>
                <td>
                  <M>{tex`x_n`}</M>
                </td>
              </tr>
              <tr>
                <th>
                  <M>{tex`p`}</M>
                </th>
                <td>
                  <M>{tex`p_1`}</M>
                </td>
                <td>
                  <M>{tex`p_2`}</M>
                </td>
                <td>…</td>
                <td>
                  <M>{tex`p_n`}</M>
                </td>
              </tr>
            </tbody>
          </table>
          <M>{tex`\sum p_i=1`}</M> (значения образуют полную группу).
        </Def>
        <Def title="Числовые характеристики">
          <MB>{tex`\begin{aligned}
M(X)&=\sum_i x_ip_i \quad\Bigl(\text{непрерывная: } \int_{-\infty}^{\infty}x f(x)\,dx\Bigr) &&\text{математическое ожидание}\\
D(X)&=M\bigl[(X-M(X))^2\bigr]=M(X^2)-\bigl(M(X)\bigr)^2 &&\text{дисперсия}\\
\sigma(X)&=\sqrt{D(X)} &&\text{среднее квадратическое (стандартное) отклонение}
\end{aligned}`}</MB>
        </Def>
        <Thesis>
          <M>{tex`M(X)`}</M> — «центр масс» распределения, число (не случайное!). <M>{tex`D(X)`}</M> — мера разброса
          в квадратных единицах, <M>{tex`\sigma`}</M> — разброс в тех же единицах, что и <M>{tex`X`}</M>.
        </Thesis>
        <Example title="Кубик">
          <MB>{tex`M(X)=\frac{1+2+\dots+6}{6}=3{,}5;\quad M(X^2)=\frac{91}{6};\quad D(X)=\frac{91}{6}-3{,}5^2=\frac{35}{12}\approx2{,}917;\quad \sigma\approx1{,}708.`}</MB>
        </Example>
        <Extra title="Свойства M и D (нужны в задачах)">
          <MB>{tex`M(aX+b)=aM(X)+b,\quad M(X+Y)=MX+MY;\qquad D(aX+b)=a^2D(X),\quad D(X+Y)=DX+DY\ (\text{X, Y независимы}).`}</MB>
          <p>
            <M>{tex`M`}</M> — линейный функционал (Л1!), а <M>{tex`D`}</M> — нет.
          </p>
        </Extra>
        <Analogy
          title="M, D, σ = агрегаты"
          csharp={`// закон распределения: (x, p)
var law = new[] { (x: 1.0, p: 1/6.0), (2.0, 1/6.0), (3.0, 1/6.0), (4.0, 1/6.0), (5.0, 1/6.0), (6.0, 1/6.0) };
double Mx = law.Sum(r => r.x * r.p);                    // M(X) = Σ xᵢpᵢ
double Dx = law.Sum(r => r.x * r.x * r.p) - Mx * Mx;    // D(X) = M(X²) − M²
double Sx = Math.Sqrt(Dx);`}
          sql={`-- закон распределения law(x, p)
SELECT sum(x * p)                          AS m,
       sum(x^2 * p) - sum(x * p)^2         AS d,
       sqrt(sum(x^2 * p) - sum(x * p)^2)   AS sigma
FROM law;

-- если строки — равновероятные наблюдения, это просто:
SELECT avg(x), var_pop(x), stddev_pop(x) FROM observations;`}
        />
      </Section>

      <Section title="5 Функция распределения и плотность">
        <Def title="Функция распределения">
          <MB>{tex`F(x)=P(X<x).`}</MB>
          <p>
            Свойства: определена на всей прямой; не убывает; <M>{tex`F(-\infty)=0`}</M>,{' '}
            <M>{tex`F(+\infty)=1`}</M>; <M>{tex`P(a\le X<b)=F(b)-F(a)`}</M>. У дискретной СВ — ступенчатая
            (скачок <M>{tex`p_i`}</M> в точке <M>{tex`x_i`}</M>).
          </p>
        </Def>
        <Erratum>
          В лекции сказано, что <M>{tex`F`}</M> «непрерывна справа». При определении{' '}
          <M>{tex`F(x)=P(X<x)`}</M> (строгое неравенство, принято в русской литературе) функция непрерывна{' '}
          <b>слева</b>. Непрерывность справа — для определения <M>{tex`F(x)=P(X\le x)`}</M>.
        </Erratum>
        <Def title="Плотность вероятности (непрерывная СВ)">
          <MB>{tex`f(x)=F'(x),\qquad F(x)=\int_{-\infty}^{x}f(t)\,dt,\qquad \int_{-\infty}^{+\infty}f(x)\,dx=1,\qquad P(a<X<b)=\int_a^b f(x)\,dx.`}</MB>
        </Def>
        <Warn title="Плотность — не вероятность">
          <M>{tex`f(x)`}</M> может быть больше 1. Вероятность — это <b>площадь</b> под <M>{tex`f`}</M>. Для
          непрерывной СВ <M>{tex`P(X=c)=0`}</M>, поэтому <M>{tex`P(a<X<b)=P(a\le X\le b)`}</M>.
        </Warn>
        <Analogy
          title="F(x) = накопленная сумма (оконная функция)"
          sql={`-- F(x) = P(X < x): сумма вероятностей СТРОГО левее x
SELECT x, p,
       coalesce(sum(p) OVER (ORDER BY x ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0) AS f_strict,
       sum(p) OVER (ORDER BY x)                                                              AS f_le  -- P(X ≤ x)
FROM law;

-- на выборке: cume_dist() — эмпирическая P(X ≤ x)
SELECT x, cume_dist() OVER (ORDER BY x) FROM observations;`}
          csharp={`// эмпирическая функция распределения F*(x) = доля наблюдений < x
Func<double, double> Fstar(IReadOnlyList<double> sample) =>
    x => sample.Count(v => v < x) / (double)sample.Count;`}
        />
        <Sub title="Равномерное распределение на [a, b]">
          <MB>{tex`f(x)=\begin{cases}\frac{1}{b-a},&x\in[a,b]\\0,&x\notin[a,b]\end{cases}\qquad F(x)=\begin{cases}0,&x<a\\\frac{x-a}{b-a},&a\le x<b\\1,&x\ge b\end{cases}`}</MB>
          <MB>{tex`M(X)=\frac{a+b}{2},\qquad D(X)=\frac{(b-a)^2}{12},\qquad \sigma=\frac{b-a}{2\sqrt3}.`}</MB>
        </Sub>
        <Sub title="Нормальное распределение N(m, σ)">
          <MB>{tex`f(x)=\frac{1}{\sigma\sqrt{2\pi}}\,e^{-\frac{(x-m)^2}{2\sigma^2}},\qquad M(X)=m,\quad D(X)=\sigma^2.`}</MB>
          <Plot
            title="Плотность N(0, 1) — кривая Гаусса"
            series={[{ name: 'f(x)', color: 'var(--s3)', points: normal }]}
            xLabel="x"
            yRange={[0, 0.45]}
            height={240}
          />
          <Def title="Функция Лапласа (в русских задачниках — от нуля)">
            <MB>{tex`\Phi(x)=\frac{1}{\sqrt{2\pi}}\int_0^x e^{-t^2/2}\,dt,\qquad \Phi(-x)=-\Phi(x),\qquad F_0(x)=0{,}5+\Phi(x).`}</MB>
            <MB>{tex`P(\alpha<X<\beta)=\Phi\!\left(\frac{\beta-m}{\sigma}\right)-\Phi\!\left(\frac{\alpha-m}{\sigma}\right),\qquad P(|X-m|<\delta)=2\Phi\!\left(\frac{\delta}{\sigma}\right).`}</MB>
          </Def>
          <Thesis title="Правило трёх сигм">
            <M>{tex`P(|X-m|<3\sigma)=2\Phi(3)\approx0{,}9973`}</M>: почти все значения нормальной СВ лежат в{' '}
            <M>{tex`m\pm3\sigma`}</M>.
          </Thesis>
          <Warn title="Две разные «Φ»">
            В русских таблицах <M>{tex`\Phi(x)=\int_0^x`}</M> (значения от −0,5 до 0,5), а в англоязычных
            источниках и в Excel/Python <M>{tex`\Phi(x)=\int_{-\infty}^x`}</M> (от 0 до 1). Перепутать их — классическая
            ошибка на 0,5.
          </Warn>
        </Sub>
        <Extra title="Схема Бернулли (нужна для Практики 3)">
          <p>
            <M>{tex`n`}</M> независимых испытаний, в каждом событие <M>{tex`A`}</M> наступает с вероятностью{' '}
            <M>{tex`p`}</M> (<M>{tex`q=1-p`}</M>). Число наступлений <M>{tex`X`}</M> — биномиальная СВ:
          </p>
          <MB>{tex`P_n(k)=C_n^k\,p^k q^{n-k},\qquad M(X)=np,\qquad D(X)=npq.`}</MB>
          <p>
            <b>Интегральная теорема Муавра–Лапласа</b> (большие <M>{tex`n`}</M>):
          </p>
          <MB>{tex`P(k_1\le X\le k_2)\approx\Phi\!\left(\frac{k_2-np}{\sqrt{npq}}\right)-\Phi\!\left(\frac{k_1-np}{\sqrt{npq}}\right).`}</MB>
        </Extra>
      </Section>

      <Section title="6 Случайные процессы и марковские цепи">
        <Def title="Случайный процесс">
          Семейство случайных величин <M>{tex`X(t)`}</M>, индексированных параметром <M>{tex`t`}</M> (обычно
          временем). При каждом фиксированном <M>{tex`t`}</M> — случайная величина (сечение), при фиксированном
          исходе — обычная функция времени (реализация, траектория).
        </Def>
        <Extra title="Характеристики процесса (есть в программе экзамена)">
          <MB>{tex`m_X(t)=M[X(t)],\qquad D_X(t)=D[X(t)],\qquad K_X(t_1,t_2)=M\bigl[(X(t_1)-m_X(t_1))(X(t_2)-m_X(t_2))\bigr].`}</MB>
          <p>
            <b>Корреляционная (ковариационная) функция</b> <M>{tex`K_X`}</M> показывает, насколько связаны
            значения процесса в два момента времени; <M>{tex`K_X(t,t)=D_X(t)`}</M>. Процесс{' '}
            <b>стационарен</b> (в широком смысле), если <M>{tex`m_X=\text{const}`}</M> и{' '}
            <M>{tex`K_X(t_1,t_2)`}</M> зависит только от <M>{tex`\tau=t_2-t_1`}</M>. В SQL аналог —{' '}
            <code>covar_pop(x_t1, x_t2)</code> и <code>corr(...)</code> по множеству реализаций.
          </p>
        </Extra>
        <Def title="Марковский процесс (процесс без последействия)">
          Для любого момента <M>{tex`t`}</M> вероятность любого будущего состояния зависит{' '}
          <b>только от настоящего</b> состояния и не зависит от того, как система в него пришла.
        </Def>
        <Compare
          leftTitle="Дискретное время (цепь Маркова)"
          left={<p>Переходы в известные моменты-такты 1, 2, 3… Интересует только последовательность состояний.</p>}
          rightTitle="Непрерывное время"
          right={<p>Важны и последовательность состояний, и моменты переходов (интенсивности переходов).</p>}
        />
        <Def title="Матрица переходов однородной цепи">
          <MB>{tex`p_{ij}=P\bigl(X_{k+1}=S_j\mid X_k=S_i\bigr),\qquad \sum_{j=0}^{n}p_{ij}=1\ \ \forall i,\qquad p^{(k+1)}=p^{(k)}P.`}</MB>
          <p>
            Цепь <b>однородна</b>, если <M>{tex`p_{ij}`}</M> не зависят от времени. Удобно задавать графом
            переходов: вершины — состояния, стрелки — <M>{tex`p_{ij}`}</M>.
          </p>
        </Def>
        <MarkovDemo />
        <Analogy
          title="Один шаг цепи = JOIN + GROUP BY"
          csharp={`// p⁽ᵏ⁺¹⁾ⱼ = Σᵢ p⁽ᵏ⁾ᵢ · pᵢⱼ
double[] Step(double[] dist, double[,] P) =>
    Enumerable.Range(0, dist.Length)
              .Select(j => Enumerable.Range(0, dist.Length).Sum(i => dist[i] * P[i, j]))
              .ToArray();

// «отсутствие памяти»: Step смотрит только на текущий dist, не на историю`}
          sql={`-- dist(state, p) — текущее распределение; trans(from_state, to_state, p)
SELECT t.to_state AS state,
       sum(d.p * t.p) AS p
FROM dist d
JOIN trans t ON t.from_state = d.state
GROUP BY t.to_state;

-- проверка стохастичности матрицы
SELECT from_state, sum(p) FROM trans GROUP BY from_state HAVING abs(sum(p) - 1) > 1e-9;`}
        />
      </Section>

      <Section id="practice" title="Практическое задание 3">
        <Task n="1" title="Сколько надо бросить игральных костей, чтобы с вероятностью, меньшей 0,3, можно было ожидать, что ни на одной не выпадет 6 очков?">
          <Steps>
            <li>
              На одной кости «не 6» с вероятностью <M>{tex`\frac56`}</M>. Кости независимы, значит для{' '}
              <M>{tex`n`}</M> костей <M>{tex`P(\text{ни одной шестёрки})=\left(\frac56\right)^n`}</M>.
            </li>
            <li>
              Условие: <M>{tex`\left(\frac56\right)^n<0{,}3`}</M>. Логарифмируем (<M>{tex`\ln\frac56<0`}</M>, знак
              неравенства меняется):
              <MB>{tex`n>\frac{\ln0{,}3}{\ln(5/6)}=\frac{-1{,}2040}{-0{,}1823}\approx6{,}60.`}</MB>
            </li>
            <li>
              Проверка: <M>{tex`(5/6)^6\approx0{,}335>0{,}3`}</M>, <M>{tex`(5/6)^7\approx0{,}279<0{,}3`}</M>.
            </li>
          </Steps>
          <Answer>
            <M>{tex`n\ge7`}</M> костей.
          </Answer>
        </Task>

        <Task n="2" title="В семье 5 детей. Найти вероятность того, что среди них не менее 3 девочек, если вероятность рождения мальчика p = 0,515.">
          <p>
            Схема Бернулли: <M>{tex`n=5`}</M>, «успех» = девочка, <M>{tex`q_д=1-0{,}515=0{,}485`}</M>.
          </p>
          <MB>{tex`\begin{aligned}
P(X\ge3)&=C_5^3\,0{,}485^3\,0{,}515^2+C_5^4\,0{,}485^4\,0{,}515+C_5^5\,0{,}485^5\\
&=10\cdot0{,}11408\cdot0{,}26523+5\cdot0{,}05533\cdot0{,}515+0{,}02684\\
&\approx0{,}3026+0{,}1425+0{,}0268=0{,}4719.
\end{aligned}`}</MB>
          <Answer>
            <M>{tex`P\approx0{,}472`}</M>.
          </Answer>
          <Warn>
            В условии дана вероятность <b>мальчика</b>; подставлять в формулу нужно вероятность девочки{' '}
            <M>{tex`0{,}485`}</M>.
          </Warn>
        </Task>

        <Task n="3" title="Вероятность сдачи вступительного экзамена 0,8. Сколько нужно абитуриентов, чтобы с вероятностью 0,9 набрать 75 человек?">
          <p>
            <M>{tex`X`}</M> — число сдавших из <M>{tex`n`}</M>, <M>{tex`X\sim Bin(n;\,0{,}8)`}</M>,{' '}
            <M>{tex`np=0{,}8n`}</M>, <M>{tex`\sqrt{npq}=0{,}4\sqrt n`}</M>. Нужно <M>{tex`P(75\le X\le n)\ge0{,}9`}</M>.
          </p>
          <Steps>
            <li>
              Интегральная теорема Муавра–Лапласа:
              <MB>{tex`P(75\le X\le n)\approx\Phi\!\left(\frac{n-0{,}8n}{0{,}4\sqrt n}\right)-\Phi\!\left(\frac{75-0{,}8n}{0{,}4\sqrt n}\right).`}</MB>
            </li>
            <li>
              Первый аргумент <M>{tex`0{,}5\sqrt n\approx5`}</M>, <M>{tex`\Phi\approx0{,}5`}</M>. Пользуясь
              нечётностью: <M>{tex`0{,}5+\Phi\!\left(\frac{0{,}8n-75}{0{,}4\sqrt n}\right)=0{,}9`}</M> ⇒{' '}
              <M>{tex`\Phi(z)=0{,}4`}</M> ⇒ <M>{tex`z\approx1{,}28`}</M> (по таблице).
            </li>
            <li>
              <MB>{tex`\frac{0{,}8n-75}{0{,}4\sqrt n}=1{,}28\ \Rightarrow\ 0{,}8n-0{,}512\sqrt n-75=0.`}</MB>
              Замена <M>{tex`u=\sqrt n`}</M>:{' '}
              <M>{tex`u=\frac{0{,}512+\sqrt{0{,}512^2+4\cdot0{,}8\cdot75}}{1{,}6}=\frac{0{,}512+15{,}500}{1{,}6}\approx10{,}008`}</M>,{' '}
              <M>{tex`n\approx100{,}16`}</M>.
            </li>
            <li>
              Округляем <b>вверх</b>: при <M>{tex`n=100`}</M> <M>{tex`z=1{,}25`}</M>, <M>{tex`P\approx0{,}894<0{,}9`}</M>;
              при <M>{tex`n=101`}</M> <M>{tex`z\approx1{,}44`}</M>, <M>{tex`P\approx0{,}925`}</M>.
            </li>
          </Steps>
          <Note title="Проверка точного минимума">
              Приближение Муавра–Лапласа без поправки даёт 101. Проверим ближайшие целые числа напрямую, сложив биномиальные вероятности.
              <MB>{tex`P_n=\sum_{k=75}^n\binom nk 0{,}8^k\,0{,}2^{n-k}.`}</MB>
              Получаем <M>{tex`P_{99}\approx0{,}87962<0{,}9`}</M> и <M>{tex`P_{100}\approx0{,}91252>0{,}9`}</M>. Ещё один абитуриент не может уменьшить число сдавших, поэтому меньшие значения n тоже не подходят.
            </Note>
            <Answer>Минимум 100 абитуриентов.</Answer>
        </Task>

        <Task
          n="4"
          title={
            <>
              Функция распределения <M>{tex`F(x)=\begin{cases}0,&x\le a\\ x/b,&x\in[a,b]\\1,&x\ge b\end{cases}`}</M>. Найти{' '}
              <M>{tex`a`}</M>, <M>{tex`b`}</M> и <M>{tex`MX`}</M>.
            </>
          }
        >
          <Steps>
            <li>
              Функция распределения непрерывной СВ непрерывна. В точке <M>{tex`x=a`}</M>: слева{' '}
              <M>{tex`0`}</M>, справа <M>{tex`a/b`}</M>. Значит <M>{tex`a/b=0\Rightarrow a=0`}</M>.
            </li>
            <li>
              В точке <M>{tex`x=b`}</M>: <M>{tex`b/b=1`}</M> — выполнено при любом <M>{tex`b>0`}</M>. Других условий нет,
              поэтому <M>{tex`b`}</M> — <b>параметр</b> (любое положительное число).
            </li>
            <li>
              <M>{tex`f(x)=F'(x)=\frac1b`}</M> на <M>{tex`[0,b]`}</M> — равномерный закон.{' '}
              <M>{tex`MX=\int_0^b x\cdot\frac1b\,dx=\frac b2`}</M>, <M>{tex`DX=\frac{b^2}{12}`}</M>.
            </li>
          </Steps>
          <Answer>
            <M>{tex`a=0`}</M>, <M>{tex`b>0`}</M> — любое (из условия однозначно не определяется),{' '}
            <M>{tex`MX=\frac b2`}</M>.
          </Answer>
        </Task>

        <Task n="5" title="Найти вероятность появления события A, если дисперсия числа появлений в трёх независимых испытаниях равна 0,63.">
          <MB>{tex`D(X)=npq=3p(1-p)=0{,}63\ \Rightarrow\ p^2-p+0{,}21=0\ \Rightarrow\ p=\frac{1\pm\sqrt{1-0{,}84}}{2}=\frac{1\pm0{,}4}{2}.`}</MB>
          <Answer>
            <M>{tex`p=0{,}3`}</M> или <M>{tex`p=0{,}7`}</M> (оба значения дают <M>{tex`D=0{,}63`}</M>).
          </Answer>
        </Task>

        <Analogy
          title="Проверка ответов методом Монте-Карло (статистическое определение вероятности)"
          csharp={`var rnd = new Random(42);
int N = 1_000_000;

// Задача 1: доля серий из 7 костей без шестёрки
double p1 = Enumerable.Range(0, N)
    .Count(_ => Enumerable.Range(0, 7).All(__ => rnd.Next(1, 7) != 6)) / (double)N;   // ≈ 0.279

// Задача 2: не менее 3 девочек из 5
double p2 = Enumerable.Range(0, N)
    .Count(_ => Enumerable.Range(0, 5).Count(__ => rnd.NextDouble() >= 0.515) >= 3) / (double)N;  // ≈ 0.472`}
          sql={`-- Задача 2 точно: сумма биномиальных вероятностей (PostgreSQL)
SELECT sum( (factorial(5) / (factorial(k) * factorial(5 - k)))::numeric
            * 0.485^k * 0.515^(5 - k) ) AS p
FROM generate_series(3, 5) AS k;          -- 0.4719`}
        />
      </Section>
    </>
  )
}
