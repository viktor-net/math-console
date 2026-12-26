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
import { M, MB, tex } from '../components/Tex'
import s from './Page.module.css'

type SpaceNode = {
  name: string
  adds: string
  gives: string
  c: string
  children?: SpaceNode[]
}

const spaceTree: SpaceNode = {
  name: 'Множество X',
  adds: 'просто набор элементов',
  gives: 'никакой структуры',
  c: 'var(--text-dim)',
  children: [
    {
      name: 'Метрическое',
      adds: '+ расстояние ρ(x, y)',
      gives: 'сходимость, шары, непрерывность',
      c: 'var(--def)',
    },
    {
      name: 'Линейное',
      adds: '+ x + y и умножение на αx',
      gives: 'базис, размерность, операторы',
      c: 'var(--example)',
      children: [
        {
          name: 'Нормированное',
          adds: '+ норма ‖x‖',
          gives: 'метрика ρ(x, y) = ‖x − y‖',
          c: 'var(--thesis)',
          children: [
            {
              name: 'Банахово',
              adds: '+ полнота',
              gives: 'пределы не «выпадают» из X',
              c: 'var(--warn)',
            },
          ],
        },
        {
          name: 'Евклидово',
          adds: '+ скалярное произведение (x, y)',
          gives: 'норма ‖x‖ = √(x, x), углы, проекции',
          c: 'var(--thm)',
          children: [
            {
              name: 'Гильбертово',
              adds: '+ полнота и бесконечная мерность',
              gives: 'ряды Фурье, проекции в L₂',
              c: 'var(--erratum)',
            },
          ],
        },
      ],
    },
  ],
}

function TreeNode({ node }: { node: SpaceNode }) {
  return (
    <li>
      <div className={s.tNode} style={{ ['--rc' as string]: node.c }}>
        <span className={s.tName}>{node.name}</span>
        <span className={s.tAdds}>{node.adds}</span>
        <span className={s.tGives}>{node.gives}</span>
      </div>
      {node.children && (
        <ul>
          {node.children.map((ch) => (
            <TreeNode key={ch.name} node={ch} />
          ))}
        </ul>
      )}
    </li>
  )
}

export default function L1Functional() {
  return (
    <>
      <PageHeader
        kicker="Занятие 1 · Раздел 1 программы"
        title="Элементы функционального анализа и теории функций"
        color="var(--s1)"
        lead={
          <>
            Главная идея функционального анализа: <b>функции — это точки</b> (векторы) в бесконечномерном
            пространстве. Тогда к ним можно применить геометрию: расстояние, длину, угол, проекции. Это фундамент
            для численных методов: «насколько приближённое решение далеко от точного?» — это вопрос о
            расстоянии между двумя функциями.
          </>
        }
      />

      <Section title="1 Дерево пространств">
        <p>
          Все пространства из лекции — это одно и то же множество, на которое последовательно навешивают
          структуру. Ветка получает всё, что было у родителя, и добавляет своё (как наследование интерфейсов).
        </p>
        <div className={s.treeChart}>
          <ul>
            <TreeNode node={spaceTree} />
          </ul>
        </div>
        <Thesis title="Цепочка порождения">
          <MB>{tex`(x,y) \;\longrightarrow\; \|x\| = \sqrt{(x,x)} \;\longrightarrow\; \rho(x,y) = \|x-y\|`}</MB>
          Скалярное произведение порождает норму, норма порождает метрику. Обратное неверно: у метрики{' '}
          <M>{tex`\max|x_k-y_k|`}</M> нет скалярного произведения, у дискретной метрики нет даже нормы.
        </Thesis>
        <Analogy title="Иерархия наследования">
          <p>
            Это ровно иерархия интерфейсов C#: <code>IMetric</code> → <code>INormed : IVectorSpace</code> →{' '}
            <code>IInnerProduct : INormed</code>. Класс, реализующий <code>IInnerProduct</code>, бесплатно получает
            реализацию <code>Norm()</code> и <code>Distance()</code> через default-методы. А «полнота» (банахово,
            гильбертово) — не новый метод, а <b>гарантия контракта</b>: любая «сходящаяся по Коши» последовательность
            вернёт значение того же типа.
          </p>
        </Analogy>
      </Section>

      <Section title="2 Элементы теории множеств">
        <Def title="Множество, элемент, подмножество">
          <p>
            <b>Множество</b> — любая совокупность объектов, объединённых по какому-либо признаку; объекты
            называются <b>элементами</b>. Запись <M>{tex`x\in A`}</M> — «x принадлежит A».
          </p>
          <MB>{tex`A \subset B \overset{def}{\Longleftrightarrow} \forall x\,(x\in A \Rightarrow x\in B), \qquad A = B \overset{def}{\Longleftrightarrow} A\subset B \wedge B \subset A`}</MB>
          <p>
            <M>{tex`\varnothing`}</M> и само <M>{tex`A`}</M> — <i>несобственные</i> подмножества, остальные —{' '}
            <i>собственные</i>. Совокупность всех подмножеств — <b>булеан</b> <M>{tex`P(A)=2^A`}</M>.
          </p>
        </Def>
        <Def title="Операции над множествами">
          <MB>{tex`\begin{aligned}
A\cup B &= \{x \mid x\in A \vee x\in B\} &&\text{объединение}\\
A\cap B &= \{x \mid x\in A \wedge x\in B\} &&\text{пересечение}\\
A\setminus B &= \{x \mid x\in A \wedge x\notin B\} &&\text{разность}\\
A\,\Delta\, B &= (A\setminus B)\cup(B\setminus A) &&\text{симметрическая разность}\\
\overline{A} &= U\setminus A &&\text{дополнение (до универсума } U)
\end{aligned}`}</MB>
        </Def>
        <Thm title="Основные свойства (законы алгебры множеств)">
          <ul>
            <li>
              коммутативность, ассоциативность, дистрибутивность:{' '}
              <M>{tex`A\cap(B\cup C) = (A\cap B)\cup(A\cap C)`}</M>;
            </li>
            <li>
              поглощение: <M>{tex`(A\cap B)\cup A = A`}</M>; двойное отрицание: <M>{tex`\overline{\overline{A}}=A`}</M>;
            </li>
            <li>
              <b>законы де Моргана</b>: <M>{tex`\overline{A\cup B} = \overline A \cap \overline B,\quad \overline{A\cap B} = \overline A\cup\overline B`}</M>;
            </li>
            <li>
              выражение разности: <M>{tex`A\setminus B = A\cap \overline B`}</M>.
            </li>
          </ul>
        </Thm>
        <Analogy
          title="Операции над множествами = операторы над выборками"
          csharp={`var A = new[] { 1, 2, 3, 4 };
var B = new[] { 3, 4, 5 };

A.Union(B);                          // A ∪ B  = {1,2,3,4,5}
A.Intersect(B);                      // A ∩ B  = {3,4}
A.Except(B);                         // A \\ B  = {1,2}
A.Except(B).Union(B.Except(A));      // A Δ B  = {1,2,5}

// Де Морган в предикатах:  !(p || q) == (!p && !q)
U.Where(x => !(inA(x) || inB(x)))    // ≡ U.Where(x => !inA(x) && !inB(x))`}
          sql={`SELECT x FROM a UNION     SELECT x FROM b;   -- A ∪ B
SELECT x FROM a INTERSECT SELECT x FROM b;   -- A ∩ B
SELECT x FROM a EXCEPT    SELECT x FROM b;   -- A \\ B

-- A Δ B
(SELECT x FROM a EXCEPT SELECT x FROM b)
UNION
(SELECT x FROM b EXCEPT SELECT x FROM a);

-- Де Морган: WHERE NOT (p OR q)  ≡  WHERE NOT p AND NOT q`}
        >
          Важная тонкость: в SQL таблица — <b>мультимножество</b> (строки могут повторяться). Математическое
          множество соответствует <code>UNION</code> (с удалением дублей), а не <code>UNION ALL</code>. В LINQ
          аналогично: <code>Union</code> — множество, <code>Concat</code> — мультимножество.
        </Analogy>
        <Erratum>
          В лекции коммутативность записана как <M>{tex`A\cap B = B\supset A`}</M>; правильно{' '}
          <M>{tex`A\cap B = B\cap A`}</M>. «Инвалютивность» → <i>инволютивность</i>.
        </Erratum>
        <Extra title="Три свойства множества, которых нет у типов в программировании">
          <ul>
            <li>
              <b>Принадлежность — это факт, а не тип.</b> Утверждение <M>{tex`x\in A`}</M> либо истинно, либо
              ложно, и другого ответа не бывает (никаких «принадлежит с оговоркой»). Поэтому множество нельзя
              частично заполнить: оно задано целиком, как только задан ответ на вопрос «что в нём лежит?».
            </li>
            <li>
              <b>Множество не типизировано и не обобщено.</b> В математике нет «множества чисел вообще»:
              множество задаётся своими элементами, и равенство определяется только ими —
              <M>{tex`A=B \;\overset{def}{\Longleftrightarrow}\; \forall x\,(x\in A \Leftrightarrow x\in B)`}</M>{' '}
              (принцип объёмности). <code>Set&lt;T&gt;</code> в C# — это шаблон-контейнер, а математическое
              множество — конкретный набор; параметра типа у него нет.
            </li>
            <li>
              <b>Дублей не существует.</b> <M>{tex`\{1,1,2\} = \{1,2\}`}</M>: элемент либо есть, либо его нет,
              кратность не хранится. Если элементы могут повторяться — это уже <i>мультимножество</i>, а не множество.
            </li>
          </ul>
          <p>
            Ближайшие аналогии: <code>HashSet&lt;T&gt;</code> и <code>Enumerable.Distinct()</code> в C#; в SQL —
            результат <code>SELECT DISTINCT</code> или <code>UNION</code> (у <code>UNION ALL</code> дубли
            остаются, это мультимножество).
          </p>
        </Extra>
      </Section>

      <Section title="3 Метрические пространства">
        <Def title="Метрическое пространство">
          <p>
            Пара <M>{tex`(X,\rho)`}</M>: множество <M>{tex`X`}</M> и функция расстояния{' '}
            <M>{tex`\rho: X\times X\to\mathbb{R}`}</M>, <M>{tex`\rho\ge 0`}</M>, такая что для любых{' '}
            <M>{tex`x,y,z\in X`}</M>:
          </p>
          <MB>{tex`\begin{aligned}
&1)\ \rho(x,y)=0 \iff x=y &&\text{(тождество)}\\
&2)\ \rho(x,y)=\rho(y,x) &&\text{(симметрия)}\\
&3)\ \rho(x,z)\le\rho(x,y)+\rho(y,z) &&\text{(неравенство треугольника)}
\end{aligned}`}</MB>
        </Def>
        <Thesis>
          Одно и то же множество точек можно метризовать по-разному, и получатся <b>разные</b> пространства.
          Поэтому пишут пару <M>{tex`(X,\rho)`}</M>, а не только <M>{tex`X`}</M>.
        </Thesis>
        <Sub title="Примеры из лекции">
          <table>
            <thead>
              <tr>
                <th>Обозначение</th>
                <th>Элементы</th>
                <th>Метрика</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>изолированные точки</td>
                <td>любое множество</td>
                <td><M>{tex`\rho=0`}</M> при <M>{tex`x=y`}</M>, иначе <M>{tex`1`}</M></td>
              </tr>
              <tr>
                <td><M>{tex`\mathbb{R}^n`}</M> (евклидово)</td>
                <td><M>{tex`(x_1,\dots,x_n)`}</M></td>
                <td><M>{tex`\sqrt{\sum (x_k-y_k)^2}`}</M></td>
              </tr>
              <tr>
                <td><M>{tex`\mathbb{R}^n_1`}</M> («манхэттен»)</td>
                <td><M>{tex`(x_1,\dots,x_n)`}</M></td>
                <td><M>{tex`\sum |x_k-y_k|`}</M></td>
              </tr>
              <tr>
                <td><M>{tex`\mathbb{R}^n_\infty`}</M> (Чебышёв)</td>
                <td><M>{tex`(x_1,\dots,x_n)`}</M></td>
                <td><M>{tex`\max_k |x_k-y_k|`}</M></td>
              </tr>
              <tr>
                <td><M>{tex`C[a,b]`}</M></td>
                <td>непрерывные функции на <M>{tex`[a,b]`}</M></td>
                <td><M>{tex`\max_{t\in[a,b]}|f(t)-g(t)|`}</M> (равномерная)</td>
              </tr>
              <tr>
                <td><M>{tex`C_2[a,b]`}</M></td>
                <td>непрерывные функции</td>
                <td><M>{tex`\left(\int_a^b (f-g)^2\,dt\right)^{1/2}`}</M> (квадратичная)</td>
              </tr>
              <tr>
                <td><M>{tex`l_2`}</M></td>
                <td>последовательности, <M>{tex`\sum x_k^2<\infty`}</M></td>
                <td><M>{tex`\sqrt{\sum_{k=1}^\infty (x_k-y_k)^2}`}</M></td>
              </tr>
              <tr>
                <td><M>{tex`m`}</M></td>
                <td>ограниченные последовательности</td>
                <td><M>{tex`\sup_k |x_k-y_k|`}</M></td>
              </tr>
              <tr>
                <td><M>{tex`l_p,\ p\ge1`}</M></td>
                <td>последовательности, <M>{tex`\sum |x_k|^p<\infty`}</M></td>
                <td><M>{tex`\left(\sum |x_k-y_k|^p\right)^{1/p}`}</M></td>
              </tr>
            </tbody>
          </table>
        </Sub>
        <Example title="Одни и те же функции — разные расстояния">
          <p>
            Пусть на <M>{tex`[0,1]`}</M>: <M>{tex`f(t)=0`}</M>, <M>{tex`g(t)=t^n`}</M>. Тогда
          </p>
          <MB>{tex`\rho_{C}(f,g) = \max_{t}|t^n| = 1, \qquad \rho_{C_2}(f,g) = \left(\int_0^1 t^{2n}dt\right)^{1/2} = \frac{1}{\sqrt{2n+1}} \xrightarrow[n\to\infty]{} 0.`}</MB>
          <p>
            В <M>{tex`C_2`}</M> функции <M>{tex`t^n`}</M> сходятся к нулю, а в <M>{tex`C`}</M> — нет: «пик» у
            правого конца остаётся высотой 1. Для численных методов это важно: <i>сходимость всегда
            понимается в какой-то метрике</i>.
          </p>
        </Example>
        <Analogy
          title="Метрики = функции расстояния"
          csharp={`double Euclid(double[] x, double[] y)   => Math.Sqrt(x.Zip(y, (a, b) => (a - b) * (a - b)).Sum());
double Manhattan(double[] x, double[] y)=> x.Zip(y, (a, b) => Math.Abs(a - b)).Sum();
double Chebyshev(double[] x, double[] y)=> x.Zip(y, (a, b) => Math.Abs(a - b)).Max();

// Метрика C[a,b] на сетке: max |f(t) - g(t)|
double DistC(Func<double,double> f, Func<double,double> g, double a, double b, int n = 10_000) =>
    Enumerable.Range(0, n + 1).Select(i => a + (b - a) * i / n)
              .Max(t => Math.Abs(f(t) - g(t)));`}
          sql={`-- векторы как таблица v(i, x, y)
SELECT sqrt(sum((x - y)^2)) AS euclid,
       sum(abs(x - y))      AS manhattan,
       max(abs(x - y))      AS chebyshev
FROM v;

-- метрика C[0,1] между sin t и t на сетке (PostgreSQL)
SELECT max(abs(sin(t) - t)) AS dist_c
FROM generate_series(0, 1, 0.001) AS t;

-- расширение pgvector: <-> (L2), <+> (L1), <=> (косинусное расстояние)`}
        />
      </Section>

      <Section title="4 Полнота">
        <Def title="Фундаментальная последовательность (последовательность Коши)">
          <MB>{tex`\{x_n\} \text{ фундаментальна} \iff \forall\varepsilon>0\ \exists N_\varepsilon:\ \forall n',n''>N_\varepsilon\quad \rho(x_{n'},x_{n''})<\varepsilon`}</MB>
          <p>Члены последовательности становятся сколь угодно близки <b>друг к другу</b>.</p>
        </Def>
        <Def title="Полное пространство">
          Метрическое пространство называется <b>полным</b>, если в нём любая фундаментальная последовательность
          сходится (к элементу этого же пространства).
        </Def>
        <Thm>Всякая сходящаяся последовательность фундаментальна (следует из неравенства треугольника).</Thm>
        <Compare
          leftTitle="Сходящаяся"
          left={
            <p>
              Есть предел <M>{tex`x`}</M>: <M>{tex`\rho(x_n,x)\to0`}</M>. Нужно <b>знать</b>, куда сходимся.
            </p>
          }
          rightTitle="Фундаментальная"
          right={
            <p>
              Члены сближаются <b>между собой</b>. Предел знать не нужно, но в неполном пространстве его может
              не оказаться.
            </p>
          }
        />
        <Example title="Неполное пространство: рациональные числа">
          <p>
            Последовательность <M>{tex`1;\ 1{,}4;\ 1{,}41;\ 1{,}414;\dots`}</M> рациональна и фундаментальна, но её
            предел <M>{tex`\sqrt2\notin\mathbb{Q}`}</M>. Значит, <M>{tex`\mathbb{Q}`}</M> неполно, а{' '}
            <M>{tex`\mathbb{R}`}</M> полно. Полны также <M>{tex`\mathbb{R}^n`}</M>, <M>{tex`C[a,b]`}</M>,{' '}
            <M>{tex`l_2`}</M>. А <M>{tex`C_2[a,b]`}</M> неполно: непрерывные функции могут сходиться в
            квадратичной метрике к разрывной «ступеньке».
          </p>
        </Example>
        <Analogy title="Зачем разработчику полнота">
          <p>
            Итерационный метод останавливается по условию <code>|x_k − x_(k−1)| &lt; ε</code>. Это и есть
            проверка фундаментальности! Полнота гарантирует, что такой процесс сходится к элементу{' '}
            <i>того же</i> пространства. Аналогия: тип <code>Fraction</code> (рациональные числа) «не замкнут
            относительно пределов», <code>√2</code> из него «выпадает». Банахово пространство — тип, из которого
            пределы не выпадают.
          </p>
        </Analogy>
      </Section>

      <Section title="5 Линейные пространства">
        <Def title="Линейное (векторное) пространство L">
          <p>
            Определены сложение <M>{tex`x+y\in L`}</M> и умножение на число <M>{tex`\alpha x\in L`}</M>, причём:
          </p>
          <MB>{tex`\begin{aligned}
&\text{I.}\ \ x+y=y+x,\quad x+(y+z)=(x+y)+z,\quad \exists\,0:\ x+0=x,\quad \exists\,(-x):\ x+(-x)=0;\\
&\text{II.}\ \ \alpha(\beta x)=(\alpha\beta)x,\quad 1\cdot x=x,\quad (\alpha+\beta)x=\alpha x+\beta x,\quad \alpha(x+y)=\alpha x+\alpha y.
\end{aligned}`}</MB>
        </Def>
        <Erratum>
          В лекции аксиома II.4 записана как <M>{tex`\alpha(x+y)=\alpha x+\beta y`}</M>; верно{' '}
          <M>{tex`\alpha(x+y)=\alpha x+\alpha y`}</M>. В примере с <M>{tex`l_2`}</M> неравенство{' '}
          <M>{tex`(a_1+a_2)^2\le a_1^2+a_2^2`}</M> неверно; правильно <M>{tex`(a_1+a_2)^2\le 2(a_1^2+a_2^2)`}</M>.
        </Erratum>
        <p>
          <b>Примеры:</b> <M>{tex`\mathbb{R}`}</M>, <M>{tex`\mathbb{R}^n`}</M>, <M>{tex`\mathbb{C}^n`}</M>,{' '}
          <M>{tex`C[a,b]`}</M>, <M>{tex`l_2`}</M>, <M>{tex`c`}</M> (сходящиеся последовательности),{' '}
          <M>{tex`c_0`}</M> (сходящиеся к 0), <M>{tex`m`}</M> (ограниченные), <M>{tex`\mathbb{R}^\infty`}</M> (все
          последовательности).
        </p>
        <Def title="Линейная зависимость, размерность, базис">
          <p>
            Элементы <M>{tex`x,y,\dots,w`}</M> <b>линейно зависимы</b>, если{' '}
            <M>{tex`\alpha x+\beta y+\dots+\mu w=0`}</M> при некоторых не всех нулевых коэффициентах. Размерность{' '}
            <M>{tex`n`}</M>: есть <M>{tex`n`}</M> независимых элементов, а любые <M>{tex`n+1`}</M> зависимы.
            Если можно найти сколь угодно много независимых — пространство <b>бесконечномерно</b> (например,{' '}
            <M>{tex`C[a,b]`}</M>: функции <M>{tex`1,t,t^2,\dots`}</M> независимы).
          </p>
        </Def>
        <Def title="Подпространство">
          Непустое <M>{tex`L'\subset L`}</M>, само являющееся линейным пространством относительно тех же операций
          (т.е. замкнутое относительно <M>{tex`+`}</M> и умножения на число). Пример: многочлены{' '}
          <M>{tex`P[a,b]\subset C[a,b]`}</M>.
        </Def>
        <Warn title="Линейное многообразие и подпространство">
          В нормированных пространствах (задачи 4–5 списка) различают: <b>линейное многообразие</b> — множество,
          замкнутое относительно линейных операций; <b>подпространство</b> — <i>замкнутое</i> (в смысле
          пределов) линейное многообразие. В конечномерном случае это одно и то же, в бесконечномерном — нет
          (многочлены в <M>{tex`C[a,b]`}</M> — многообразие, но не замкнутое).
        </Warn>
        <Analogy
          title="Линейное пространство = тип с операциями + и ·"
          csharp={`// .NET generic math: «вектором» является всё, что умеет + и умножение на скаляр
public readonly record struct Vec(double[] X) :
    IAdditionOperators<Vec, Vec, Vec>,
    IMultiplyOperators<Vec, double, Vec>
{
    public static Vec operator +(Vec a, Vec b) => new(a.X.Zip(b.X, (p, q) => p + q).ToArray());
    public static Vec operator *(Vec a, double k) => new(a.X.Select(p => p * k).ToArray());
}
// Func<double,double> — тоже «вектор»: (f+g)(t)=f(t)+g(t), (αf)(t)=α·f(t)
Func<double,double> Add(Func<double,double> f, Func<double,double> g) => t => f(t) + g(t);`}
        />
      </Section>

      <Section title="6 Функционалы и операторы">
        <Def title="Функционал">
          <p>
            Числовая функция <M>{tex`f: L\to\mathbb{R}`}</M> (или <M>{tex`\mathbb{C}`}</M>) на линейном
            пространстве. <b>Линейный</b> = аддитивный и однородный:
          </p>
          <MB>{tex`f(x+y)=f(x)+f(y), \qquad f(\alpha x)=\alpha f(x).`}</MB>
          <p>
            Примеры: <M>{tex`f(x)=\sum a_i x_i`}</M> в <M>{tex`\mathbb{R}^n`}</M>;{' '}
            <M>{tex`I(x)=\int_a^b x(t)\,dt`}</M> и <M>{tex`F(x)=\int_a^b x(t)y_0(t)\,dt`}</M> в{' '}
            <M>{tex`C[a,b]`}</M>.
          </p>
        </Def>
        <Def title="Линейный оператор">
          <p>
            Отображение <M>{tex`A: E\to E_1`}</M> между линейными пространствами, такое что
          </p>
          <MB>{tex`A(\alpha x_1+\beta x_2)=\alpha A x_1+\beta A x_2.`}</MB>
          <p>
            <M>{tex`D_A`}</M> — область определения; <M>{tex`\operatorname{Ker}A=\{x: Ax=0\}`}</M> — ядро;{' '}
            <M>{tex`\operatorname{Im}A=\{Ax: x\in D_A\}`}</M> — образ. Функционал — частный случай оператора
            при <M>{tex`E_1=\mathbb{R}`}</M>.
          </p>
        </Def>
        <Thm>
          В конечномерном случае любой линейный оператор <M>{tex`A:\mathbb{R}^n\to\mathbb{R}^m`}</M> задаётся
          матрицей <M>{tex`(a_{ki})`}</M>: <M>{tex`Ae_i=\sum_{k=1}^{m} a_{ki}f_k`}</M> — и автоматически
          непрерывен.
        </Thm>
        <Example title="Интегральный оператор">
          <MB>{tex`(Ky)(t)=\int_a^b K(t,\tau)\,y(\tau)\,d\tau, \qquad K: C[a,b]\to C[a,b].`}</MB>
          <p>Это «бесконечномерная матрица»: индексы <M>{tex`t,\tau`}</M> стали непрерывными, сумма — интегралом.</p>
        </Example>
        <Analogy
          title="Функционал = агрегат, оператор = Select / JOIN"
          csharp={`// Линейный функционал: Σ aᵢ xᵢ — агрегат, линейный по x
double F(double[] x) => a.Zip(x, (ai, xi) => ai * xi).Sum();
// Max — тоже функционал, но НЕ линейный: max(x+y) ≠ max(x)+max(y)

// Линейный оператор: вектор → вектор (y = A·x)
double[] Apply(double[,] A, double[] x) =>
    Enumerable.Range(0, A.GetLength(0))
              .Select(i => Enumerable.Range(0, x.Length).Sum(j => A[i, j] * x[j]))
              .ToArray();

// Ядро: Ker A = { x : A x = 0 }
var ker = candidates.Where(x => Apply(A, x).All(v => Math.Abs(v) < 1e-12));`}
          sql={`-- функционал (агрегат): f(x) = Σ aᵢ·xᵢ
SELECT sum(a.v * x.v) FROM a JOIN x USING (i);

-- оператор y = A·x, матрица в «разреженном» виде a(i, j, v)
SELECT a.i, sum(a.v * x.v) AS y
FROM a JOIN x ON x.j = a.j
GROUP BY a.i;`}
        >
          SUM — линейный агрегат (<code>SUM(x+y) = SUM(x)+SUM(y)</code>), поэтому он функционал в смысле
          лекции. MAX и AVG над модулями — нелинейны, но, как увидим ниже, max|x| — это <b>норма</b>.
        </Analogy>
      </Section>

      <Section title="7 Спектр оператора">
        <Def title="Собственное значение, спектр">
          <p>
            Число <M>{tex`\lambda`}</M> — <b>собственное значение</b> оператора <M>{tex`A`}</M>, если уравнение{' '}
            <M>{tex`Ax=\lambda x`}</M> имеет ненулевое решение <M>{tex`x`}</M> (собственный вектор/функцию).
            Значение <M>{tex`\lambda`}</M> <b>регулярно</b>, если оператор <M>{tex`(A-\lambda I)^{-1}`}</M> существует,
            определён на всём пространстве и ограничен. Всё нерегулярное — <b>спектр</b>.
          </p>
        </Def>
        <Thesis title="Три возможности для λ">
          <ol>
            <li>
              <M>{tex`Ax=\lambda x`}</M> имеет ненулевое решение → <M>{tex`\lambda`}</M> собственное (в спектре);
            </li>
            <li>
              <M>{tex`(A-\lambda I)^{-1}`}</M> существует, ограничен и определён везде → <M>{tex`\lambda`}</M>{' '}
              регулярное;
            </li>
            <li>
              (только в бесконечномерном случае) <M>{tex`(A-\lambda I)^{-1}`}</M> существует, но определён не
              везде или неограничен → <M>{tex`\lambda`}</M> в спектре, но <b>не</b> собственное.
            </li>
          </ol>
          В <M>{tex`\mathbb{C}^n`}</M> спектр = множество собственных значений (корни{' '}
          <M>{tex`\det(A-\lambda E)=0`}</M>), в бесконечномерном случае спектр шире.
        </Thesis>
        <Example title="Матрица 2×2">
          <MB>{tex`A=\begin{pmatrix}2&1\\1&2\end{pmatrix},\quad \det(A-\lambda E)=(2-\lambda)^2-1=0 \Rightarrow \lambda_1=1,\ \lambda_2=3,`}</MB>
          <p>
            собственные векторы <M>{tex`(1,-1)^T`}</M> и <M>{tex`(1,1)^T`}</M>: оператор растягивает вдоль них в 1 и
            3 раза. Бесконечномерный пример: <M>{tex`A=\frac{d^2}{dt^2}`}</M> на функциях с{' '}
            <M>{tex`x(0)=x(\pi)=0`}</M>: <M>{tex`\sin nt`}</M> — собственные функции,{' '}
            <M>{tex`\lambda_n=-n^2`}</M>. Именно они появятся в решении Практики 2.
          </p>
        </Example>
      </Section>

      <Section title="8 Нормированные и банаховы пространства">
        <Def title="Норма">
          <p>
            Функционал <M>{tex`\|\cdot\|: L\to\mathbb{R}`}</M> на линейном пространстве, такой что:
          </p>
          <MB>{tex`\begin{aligned}
&1)\ \|x\|\ge0,\quad \|x\|=0 \iff x=0;\\
&2)\ \|x+y\|\le\|x\|+\|y\| &&\text{(неравенство треугольника)};\\
&3)\ \|\alpha x\|=|\alpha|\,\|x\| &&\text{(однородность)}.
\end{aligned}`}</MB>
          <p>
            Нормированное пространство становится метрическим: <M>{tex`\rho(x,y)=\|x-y\|`}</M>.
          </p>
        </Def>
        <Def title="Банахово пространство (B-пространство)">Полное нормированное пространство.</Def>
        <p>
          <b>Примеры норм:</b> <M>{tex`\|x\|_2=\sqrt{\sum x_k^2}`}</M>, <M>{tex`\|x\|_1=\sum|x_k|`}</M>,{' '}
          <M>{tex`\|x\|_\infty=\max|x_k|`}</M> в <M>{tex`\mathbb{R}^n`}</M>; <M>{tex`\|f\|=\max_{[a,b]}|f(t)|`}</M> в{' '}
          <M>{tex`C[a,b]`}</M>; <M>{tex`\|x\|=\sup_k|x_k|`}</M> в <M>{tex`m`}</M>.
        </p>
        <Warn title="Метрика и норма">
          Метрика — расстояние между <b>двумя</b> точками, определена на любом множестве. Норма — «длина»{' '}
          <b>одного</b> элемента, требует линейной структуры (нужны <M>{tex`x-y`}</M> и <M>{tex`\alpha x`}</M>).
          Дискретная метрика (0/1) не порождается никакой нормой: нарушена однородность{' '}
          <M>{tex`\rho(2x,0)=1\ne2\rho(x,0)`}</M>.
        </Warn>
        <Thesis title="Как проверить, что формула — норма">
          Проверить три аксиомы. Чаще всего ломается <b>первая</b>: найдите ненулевой <M>{tex`x`}</M> с{' '}
          <M>{tex`\|x\|=0`}</M>. Константа <M>{tex`x(t)=c\ne0`}</M> — любимый контрпример для формул, в которые входит
          только производная.
        </Thesis>
      </Section>

      <Section title="9 Евклидовы и гильбертовы пространства">
        <Def title="Скалярное произведение, евклидово пространство">
          <p>
            Функция <M>{tex`(x,y)`}</M> на действительном линейном пространстве, такая что:
          </p>
          <MB>{tex`(x,y)=(y,x),\quad (x_1+x_2,y)=(x_1,y)+(x_2,y),\quad (\lambda x,y)=\lambda(x,y),\quad (x,x)\ge0,\ (x,x)=0\iff x=0.`}</MB>
          <p>
            Линейное пространство со скалярным произведением — <b>евклидово</b>. Норма:{' '}
            <M>{tex`\|x\|=\sqrt{(x,x)}`}</M>, угол: <M>{tex`\cos\varphi=\frac{(x,y)}{\|x\|\,\|y\|}`}</M>.{' '}
            <M>{tex`(x,y)=0`}</M> — <b>ортогональность</b>.
          </p>
        </Def>
        <p>
          <b>Примеры:</b> <M>{tex`\mathbb{R}^n`}</M> с <M>{tex`(x,y)=\sum x_ky_k`}</M> (базис{' '}
          <M>{tex`e_1,\dots,e_n`}</M>); <M>{tex`l_2`}</M> с <M>{tex`\sum_{k=1}^\infty x_ky_k`}</M>;{' '}
          <M>{tex`C_2[a,b]`}</M> с <M>{tex`(f,g)=\int_a^b f(t)g(t)\,dt`}</M> (ортогональный базис —
          тригонометрическая система <M>{tex`\tfrac12,\ \cos\frac{2\pi nt}{b-a},\ \sin\frac{2\pi nt}{b-a}`}</M>).
        </p>
        <Erratum>
          В лекции скалярное произведение в <M>{tex`C_2[a,b]`}</M> записано как{' '}
          <M>{tex`\int (f g)^2dt`}</M>; правильно <M>{tex`\int_a^b f(t)g(t)\,dt`}</M> (иначе нарушается линейность).
        </Erratum>
        <Def title="Гильбертово пространство H">
          <ol>
            <li>
              <M>{tex`H`}</M> — евклидово (есть скалярное произведение);
            </li>
            <li>
              <M>{tex`H`}</M> полно в метрике <M>{tex`\rho(f,g)=\|f-g\|`}</M>;
            </li>
            <li>
              <M>{tex`H`}</M> бесконечномерно.
            </li>
          </ol>
          Пример: <M>{tex`l_2`}</M>. (<M>{tex`C_2[a,b]`}</M> — не гильбертово, т.к. неполно; его пополнение —{' '}
          <M>{tex`L_2[a,b]`}</M>.)
        </Def>
        <Compare
          leftTitle="Банахово"
          left={<p>полное + <b>норма</b>. Есть длины, но нет углов. Пример: <M>{tex`C[a,b]`}</M>, <M>{tex`m`}</M>.</p>}
          rightTitle="Гильбертово"
          right={
            <p>
              полное + <b>скалярное произведение</b>. Есть углы, ортогональность, проекции. Пример:{' '}
              <M>{tex`l_2`}</M>, <M>{tex`L_2`}</M>.
            </p>
          }
        />
        <Analogy
          title="Скалярное произведение = SUM по JOIN"
          csharp={`double Dot(double[] x, double[] y) => x.Zip(y, (a, b) => a * b).Sum();
double Norm(double[] x)            => Math.Sqrt(Dot(x, x));
double Cos(double[] x, double[] y) => Dot(x, y) / (Norm(x) * Norm(y));   // косинусное сходство

// (f,g) в C₂[a,b] — интеграл, на сетке ≈ Σ f(tᵢ) g(tᵢ) Δt`}
          sql={`-- векторы x(i, v) и y(i, v)
SELECT sum(x.v * y.v)                                         AS dot,
       sum(x.v * y.v) / (sqrt(sum(x.v^2)) * sqrt(sum(y.v^2))) AS cos_phi
FROM x JOIN y USING (i);

-- ортогональность sin и cos на [0, 2π]: (sin, cos) ≈ 0
SELECT sum(sin(t) * cos(t)) * 0.001 FROM generate_series(0, 2*pi(), 0.001) t;`}
        >
          Косинусное сходство в поиске по эмбеддингам (pgvector, оператор <code>&lt;=&gt;</code>) — это ровно
          угол из определения евклидова пространства.
        </Analogy>
      </Section>

      <Section id="practice" title="Практическое задание 1 — решения">
        <Note>
          Практика 1 = задачи <b>1, 2</b> и <b>8</b> из «Списка задач с решениями» (задача 3 практики — это
          задача 8 списка). Ниже — аккуратные решения, где исправлены неточности исходного файла.
        </Note>

        <Task n="1" title={<>Пусть <M>{tex`X`}</M> — ЛНП. Доказать: <M>{tex`\forall x,y\in X:\ \|x\|\le\max(\|x+y\|,\|x-y\|)`}</M>.</>}>
          <Steps>
            <li>
              Представим <M>{tex`2x=(x+y)+(x-y)`}</M>.
            </li>
            <li>
              По однородности и неравенству треугольника:{' '}
              <MB>{tex`2\|x\|=\|2x\|=\|(x+y)+(x-y)\|\le\|x+y\|+\|x-y\|.`}</MB>
            </li>
            <li>
              Среднее двух чисел не больше их максимума:
              <MB>{tex`\|x\|\le\frac{\|x+y\|+\|x-y\|}{2}\le\max(\|x+y\|,\|x-y\|).\ \blacksquare`}</MB>
            </li>
          </Steps>
          <Thesis>Использованы только аксиомы 2 и 3 нормы, т.е. утверждение верно в любом ЛНП.</Thesis>
        </Task>

        <Task n="2" title={<>Можно ли в <M>{tex`C^1[a,b]`}</M> принять за норму:</>}>
          <p>
            Для каждой формулы проверяем три аксиомы. <M>{tex`C^1[a,b]`}</M> — функции с непрерывной производной.
          </p>
          <table>
            <thead>
              <tr>
                <th>Формула</th>
                <th>Норма?</th>
                <th>Почему</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>A) <M>{tex`\max|x(t)|`}</M></td>
                <td className={s.ok}>да</td>
                <td>это норма <M>{tex`C[a,b]`}</M>, сужение на подмножество <M>{tex`C^1`}</M> сохраняет аксиомы</td>
              </tr>
              <tr>
                <td>B) <M>{tex`\max|x'(t)|`}</M></td>
                <td className={s.bad}>нет</td>
                <td>
                  <M>{tex`x(t)=c\ne0`}</M>: <M>{tex`\|x\|=0`}</M>, но <M>{tex`x\ne0`}</M> — нарушена аксиома 1
                </td>
              </tr>
              <tr>
                <td>C) <M>{tex`|x(b)-x(a)|+\max|x'|`}</M></td>
                <td className={s.bad}>нет</td>
                <td>
                  тот же контрпример <M>{tex`x=c\ne0`}</M>: <M>{tex`0+0=0`}</M>
                </td>
              </tr>
              <tr>
                <td>D) <M>{tex`|x(a)|+\max|x'|`}</M></td>
                <td className={s.ok}>да</td>
                <td>значение в точке «ловит» константу</td>
              </tr>
              <tr>
                <td>E) <M>{tex`\int_a^b|x|\,dt+\max|x'|`}</M></td>
                <td className={s.ok}>да</td>
                <td>интеграл от модуля «ловит» константу</td>
              </tr>
            </tbody>
          </table>

          <Sub title="A) подробно">
            <MB>{tex`\begin{aligned}
&1)\ \max|x(t)|\ge0;\ \ \max|x(t)|=0 \iff |x(t)|=0\ \forall t \iff x\equiv0.\\
&2)\ \|\lambda x\|=\max|\lambda x(t)|=|\lambda|\max|x(t)|=|\lambda|\,\|x\|.\\
&3)\ \max|x+y|\le\max\bigl(|x|+|y|\bigr)\le\max|x|+\max|y|.
\end{aligned}`}</MB>
            <Note>
              Это норма, но <M>{tex`C^1[a,b]`}</M> с ней <b>не банахово</b>: гладкие функции могут равномерно
              сходиться к <M>{tex`|t|`}</M>, у которой нет производной в нуле.
            </Note>
          </Sub>
          <Sub title="D) подробно">
            <MB>{tex`\begin{aligned}
&1)\ \|x\|=0 \Rightarrow |x(a)|=0 \text{ и } \max|x'|=0 \Rightarrow x'\equiv0 \Rightarrow x\equiv\text{const}=x(a)=0.\\
&2)\ \|\lambda x\|=|\lambda x(a)|+\max|\lambda x'(t)|=|\lambda|\bigl(|x(a)|+\max|x'(t)|\bigr).\\
&3)\ |x(a)+y(a)|+\max|x'+y'|\le|x(a)|+|y(a)|+\max|x'|+\max|y'|=\|x\|+\|y\|.
\end{aligned}`}</MB>
            <Erratum>
              В файле с решениями в пункте D.3 под максимумом стоят <M>{tex`x(t),y(t)`}</M> вместо производных{' '}
              <M>{tex`x'(t),y'(t)`}</M>; а в A.2 лишняя <M>{tex`\lambda`}</M> под модулем.
            </Erratum>
          </Sub>
          <Sub title="E) подробно">
            <p>
              1) Если <M>{tex`\|x\|=0`}</M>, то <M>{tex`\int_a^b|x|dt=0`}</M>. Если бы{' '}
              <M>{tex`x(t_0)\ne0`}</M>, то по непрерывности <M>{tex`|x(t)|>\frac{|x(t_0)|}{2}`}</M> на некотором
              отрезке длины <M>{tex`\delta>0`}</M>, и интеграл был бы <M>{tex`\ge\frac{|x(t_0)|\delta}{2}>0`}</M>.
              Значит <M>{tex`x\equiv0`}</M>. 2) и 3) — из линейности интеграла и производной и неравенства{' '}
              <M>{tex`|x+y|\le|x|+|y|`}</M>.
            </p>
          </Sub>
          <Answer>
            A, D, E — можно; B, C — нельзя (не выполнена аксиома <M>{tex`\|x\|=0\Rightarrow x=0`}</M>).
          </Answer>
        </Task>

        <Task n="3" title={<>Пусть <M>{tex`X`}</M> — ЛНП, <M>{tex`A\subset X`}</M> фиксировано. Доказать, что <M>{tex`f(x)=\rho(x,A)`}</M> непрерывно.</>}>
          <p>
            По определению <M>{tex`\rho(x,A)=\inf_{a\in A}\|x-a\|`}</M> (расстояние до ближайшей «точки» множества;
            считаем <M>{tex`A\ne\varnothing`}</M>).
          </p>
          <Steps>
            <li>
              Для любых <M>{tex`x,y\in X`}</M> и любого <M>{tex`a\in A`}</M> по неравенству треугольника:
              <MB>{tex`\rho(x,A)\le\|x-a\|\le\|x-y\|+\|y-a\|.`}</MB>
            </li>
            <li>
              Левая часть не зависит от <M>{tex`a`}</M>; берём инфимум по <M>{tex`a\in A`}</M> справа:
              <MB>{tex`\rho(x,A)\le\|x-y\|+\rho(y,A)\ \Rightarrow\ \rho(x,A)-\rho(y,A)\le\|x-y\|.`}</MB>
            </li>
            <li>
              Поменяв <M>{tex`x`}</M> и <M>{tex`y`}</M> местами, получаем то же с другим знаком, итого:
              <MB>{tex`|f(x)-f(y)|=|\rho(x,A)-\rho(y,A)|\le\|x-y\|.`}</MB>
            </li>
            <li>
              Это условие Липшица с константой 1. Для любого <M>{tex`\varepsilon>0`}</M> берём{' '}
              <M>{tex`\delta=\varepsilon`}</M>: из <M>{tex`\|x-y\|<\delta`}</M> следует{' '}
              <M>{tex`|f(x)-f(y)|<\varepsilon`}</M>. Значит, <M>{tex`f`}</M> (даже равномерно) непрерывна.{' '}
              <M>{tex`\blacksquare`}</M>
            </li>
          </Steps>
          <Analogy
            csharp={`// ρ(x, A) = inf по a∈A ‖x − a‖ — для конечного A это просто Min
double DistToSet(Vec x, IEnumerable<Vec> A) => A.Min(a => Norm(x - a));
// Сдвинули x на h — ответ изменится не больше чем на ‖h‖ (липшицевость)`}
            sql={`-- расстояние от точки (px, py) до множества точек a(x, y) — «ближайший сосед»
SELECT min(sqrt((a.x - :px)^2 + (a.y - :py)^2)) FROM a;`}
          />
        </Task>
      </Section>

      <Section title="Дополнительные задачи 3–5 из «Списка задач»">
        <Task n="3" title={<>Будет ли множество всех многочленов в <M>{tex`C[a,b]`}</M> открытым? замкнутым?</>}>
          <p>
            <b>Не открыто.</b> Открытость: вместе с каждой точкой содержит и некоторый шар вокруг неё. Возьмём
            многочлен <M>{tex`p`}</M> и любое <M>{tex`\varepsilon>0`}</M>. Функция{' '}
            <M>{tex`q(t)=p(t)+\frac{\varepsilon}{2}\sin t`}</M> — не многочлен, но{' '}
            <M>{tex`\|q-p\|=\frac{\varepsilon}{2}\max|\sin t|<\varepsilon`}</M>. Шар не лежит во множестве.
          </p>
          <p>
            <b>Не замкнуто.</b> Замкнутость: содержит пределы всех своих сходящихся последовательностей. Частичные
            суммы ряда Тейлора <M>{tex`\sum_{k=0}^n \frac{t^k}{k!}`}</M> — многочлены и сходятся равномерно на{' '}
            <M>{tex`[a,b]`}</M> к <M>{tex`e^t`}</M>, который многочленом не является. (По теореме Вейерштрасса
            замыкание многочленов — всё <M>{tex`C[a,b]`}</M>.)
          </p>
          <Erratum>
            В файле аргумент про «средние Чезаро/Фейера» некорректен: это тригонометрические многочлены, и из них
            не следует нужный вывод. Используйте рассуждение выше.
          </Erratum>
        </Task>

        <Task n="4" title="Всякое конечномерное линейное многообразие в ЛНП есть подпространство (т.е. замкнуто).">
          <p>
            <b>Идея решения из файла:</b> от противного. Пусть <M>{tex`x_n\in L`}</M>, <M>{tex`x_n\to x_0\notin L`}</M>.
            Функция <M>{tex`\varphi(x)=\|x-x_0\|`}</M> непрерывна на <M>{tex`L`}</M>; на ограниченном замкнутом
            конечномерном множестве <M>{tex`F=L\cap\overline{S}(x_0,\varphi(x_1))`}</M> она достигает минимума в
            некоторой <M>{tex`x_*`}</M>, и <M>{tex`\rho(x_0,L)=\|x_0-x_*\|>0`}</M> (ведь <M>{tex`x_0\notin L`}</M>). Но из{' '}
            <M>{tex`x_n\to x_0`}</M> следует <M>{tex`\rho(x_0,L)\le\|x_n-x_0\|\to0`}</M>. Противоречие.
          </p>
          <Thesis>
            Ключ — компактность: в конечномерном пространстве ограниченное замкнутое множество компактно, поэтому
            минимум расстояния достигается. В бесконечномерном это ломается.
          </Thesis>
        </Task>

        <Task n="5" title={<>Пусть <M>{tex`L\subset X`}</M> — линейное многообразие, <M>{tex`L\ne X`}</M>. Доказать, что <M>{tex`L`}</M> не содержит никакого шара.</>}>
          <Steps>
            <li>
              Пусть, от противного, <M>{tex`S(x_0,\varepsilon)\subset L`}</M>. Центр <M>{tex`x_0\in L`}</M>.
            </li>
            <li>
              Возьмём произвольный <M>{tex`z\in X`}</M>, <M>{tex`z\ne0`}</M>. Точка{' '}
              <M>{tex`x_0+\frac{\varepsilon}{2}\frac{z}{\|z\|}`}</M> лежит в шаре (расстояние до центра{' '}
              <M>{tex`\varepsilon/2`}</M>), значит в <M>{tex`L`}</M>.
            </li>
            <li>
              <M>{tex`L`}</M> — линейное многообразие, вычтем <M>{tex`x_0\in L`}</M>:{' '}
              <M>{tex`\frac{\varepsilon}{2\|z\|}z\in L`}</M>; умножим на <M>{tex`\frac{2\|z\|}{\varepsilon}`}</M>:{' '}
              <M>{tex`z\in L`}</M>.
            </li>
            <li>
              Итак, <M>{tex`X\subset L`}</M>, т.е. <M>{tex`L=X`}</M> — противоречие. <M>{tex`\blacksquare`}</M>
            </li>
          </Steps>
          <Thesis>Шар «видит» все направления, а линейная оболочка всех направлений — всё пространство.</Thesis>
        </Task>
      </Section>

      <Section title="Прочие опечатки лекции 1 (для внимательного чтения)">
        <table className={s.errTable}>
          <tbody>
            <tr>
              <td>с. 6</td>
              <td>
                В доказательстве полноты <M>{tex`\mathbb{R}^n`}</M> сумма должна идти до <M>{tex`n`}</M>, а не до{' '}
                <M>{tex`\infty`}</M>.
              </td>
            </tr>
            <tr>
              <td>с. 5</td>
              <td>
                В <M>{tex`l_p`}</M> под степенью нужен модуль: <M>{tex`|x_k-y_k|^p`}</M>.
              </td>
            </tr>
            <tr>
              <td>с. 11</td>
              <td>
                <M>{tex`Ae_i=\sum_{k=1}^{m}a_{ki}f_k`}</M> (суммирование по <M>{tex`k`}</M> до <M>{tex`m`}</M>).
                Однородность интегрального оператора: <M>{tex`K(\alpha y)=\alpha Ky`}</M>.
              </td>
            </tr>
            <tr>
              <td>с. 12</td>
              <td>
                «A есть регулярная точка» → <M>{tex`\lambda`}</M> есть регулярная точка; «X» в{' '}
                <M>{tex`(A-XI)^{-1}`}</M> — это <M>{tex`\lambda`}</M>.
              </td>
            </tr>
          </tbody>
        </table>
        <Extra title="Что ещё спрашивают по этой теме на экзамене">
          <ul>
            <li>
              Неравенства Коши–Буняковского <M>{tex`|(x,y)|\le\|x\|\|y\|`}</M> и Минковского (треугольник для{' '}
              <M>{tex`l_p`}</M>).
            </li>
            <li>
              Норма оператора <M>{tex`\|A\|=\sup_{\|x\|\le1}\|Ax\|`}</M>; ограниченность ⇔ непрерывность для
              линейных операторов.
            </li>
            <li>
              Принцип сжимающих отображений (Банаха): если <M>{tex`\rho(Ax,Ay)\le q\rho(x,y)`}</M>,{' '}
              <M>{tex`q<1`}</M>, в полном пространстве — есть единственная неподвижная точка, к ней сходятся
              итерации. Это теоретическая основа метода простых итераций из Л5.
            </li>
          </ul>
        </Extra>
      </Section>
    </>
  )
}
