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
  Sub,
  Task,
  Thesis,
  Thm,
  Warn,
} from '../components/Blocks'
import { Plot } from '../components/Plot'
import { M, MB, tex } from '../components/Tex'
import s from './Page.module.css'

const y = (x: number, t: number) => t * t + ((2 / 3) * Math.exp(t) + (1 / 3) * Math.exp(-2 * t)) * Math.sin(x)
const xs = Array.from({ length: 61 }, (_, i) => (Math.PI * i) / 60)
// Пять кривых одного графика — мягкая синяя шкала от насыщенного к серому.
const colors = ['#3f7bd6', '#5b8ad6', '#7ba0dd', '#9db4de', '#8290a3']
const curves = [0, 0.25, 0.5, 0.75, 1].map((t, i) => ({
  name: `t = ${t}`,
  color: colors[i],
  points: xs.map((x) => [x, y(x, t)] as [number, number]),
}))

export default function L2Pde() {
  return (
    <>
      <PageHeader
        kicker="Занятие 2 · Раздел 1 программы"
        title="Дифференциальные уравнения в частных производных и математическая физика"
        color="var(--s1)"
        lead={
          <>
            Уравнение в частных производных (УрЧП) связывает неизвестную функцию нескольких переменных (например,
            температуру <M>{tex`u(x,t)`}</M>) с её производными. Само уравнение — это «закон природы», а{' '}
            <b>начальные и граничные условия</b> выделяют из бесконечного семейства решений одно — нужное.
          </>
        }
      />

      <Section title="1 Основные определения">
        <Def title="УрЧП порядка m">
          <p>
            Пусть <M>{tex`D\subset\mathbb{R}^n`}</M> — область, <M>{tex`x=(x_1,\dots,x_n)`}</M>. Уравнение
          </p>
          <MB label="(2.1)">{tex`F\!\left(x,\,u,\,\frac{\partial u}{\partial x_1},\dots,\frac{\partial^k u}{\partial x_1^{i_1}\cdots\partial x_n^{i_n}},\dots,\frac{\partial^m u}{\partial x_n^{m}}\right)=0,\quad \sum_j i_j = k\le m`}</MB>
          <p>
            называется <b>УрЧП порядка m</b> (порядок = наивысший порядок входящей производной).
          </p>
        </Def>
        <Def title="Классическое (регулярное) решение">
          Функция <M>{tex`u(x)`}</M>, непрерывная в <M>{tex`D`}</M> вместе со всеми входящими в уравнение
          производными и обращающая уравнение в тождество.
        </Def>
        <Def title="Линейное, однородное, квазилинейное">
          <ul>
            <li>
              <b>Линейное</b>: <M>{tex`F`}</M> линейно по <M>{tex`u`}</M> и всем её производным. Записывается{' '}
              <M>{tex`Lu=f(x)`}</M>, где <M>{tex`L`}</M> — линейный дифференциальный оператор.
            </li>
            <li>
              <b>Однородное</b>: линейное с <M>{tex`f(x)=0`}</M>; иначе — <b>неоднородное</b>.
            </li>
            <li>
              <b>Квазилинейное</b>: линейно только по <i>старшим</i> производным (порядка m), а младшие и{' '}
              <M>{tex`u`}</M> могут входить как угодно.
            </li>
          </ul>
        </Def>
        <Example title="Распознаём">
          <ul>
            <li>
              <M>{tex`u_t-2u_{xx}=2t+2e^t\sin x`}</M> — линейное, неоднородное, 2-го порядка.
            </li>
            <li>
              <M>{tex`u_t=(u^m u_x)_x`}</M> (нелинейная теплопроводность) — квазилинейное: после раскрытия{' '}
              <M>{tex`u^m u_{xx}+m u^{m-1}u_x^2`}</M> старшая производная входит линейно, но с коэффициентом,
              зависящим от <M>{tex`u`}</M>.
            </li>
            <li>
              <M>{tex`u_t+u\,u_x=0`}</M> (уравнение Хопфа) — квазилинейное 1-го порядка.
            </li>
          </ul>
        </Example>
        <Analogy title="Линейность = принцип суперпозиции">
          <p>
            Если <M>{tex`L`}</M> линеен, то <M>{tex`L(\alpha u_1+\beta u_2)=\alpha Lu_1+\beta Lu_2`}</M> — тот же
            линейный оператор из Л1. Практический смысл: решение можно собрать <b>как сумму</b> простых решений
            (так мы и решим Практику 2). Это как <code>Select</code>, который распределяется по{' '}
            <code>Concat</code>: <code>xs.Concat(ys).Select(f) == xs.Select(f).Concat(ys.Select(f))</code>.
          </p>
        </Analogy>
      </Section>

      <Section title="2 Классификация уравнений 2-го порядка">
        <Def title="Линейное УрЧП 2-го порядка и его характеристическая форма">
          <MB label="(2.3)">{tex`\sum_{i,j=1}^{n}a_{ij}(x)\frac{\partial^2u}{\partial x_i\partial x_j}+\sum_{i=1}^{n}b_i(x)\frac{\partial u}{\partial x_i}+c(x)u=f(x)`}</MB>
          <p>Ставим в соответствие квадратичную форму (берём только старшие коэффициенты):</p>
          <MB>{tex`Q(\lambda_1,\dots,\lambda_n)=\sum_{i,j=1}^{n}a_{ij}\lambda_i\lambda_j \;\xrightarrow{\text{невырожд. замена}}\; \tilde Q=\sum_{i=1}^{n}\alpha_i\mu_i^2,\quad \alpha_i\in\{-1,0,1\}.`}</MB>
        </Def>
        <Thm title="Тип уравнения в точке x определяется каноническим видом Q">
          <div className={s.typeGrid}>
            <div className={s.typeCard} style={{ ['--tc' as string]: 'var(--def)' }}>
              <h4>Эллиптический</h4>
              <p>
                все <M>{tex`\alpha_i\ne0`}</M> и <b>одного знака</b>
              </p>
              <p>
                <M>{tex`u_{xx}+u_{yy}=0`}</M>
              </p>
            </div>
            <div className={s.typeCard} style={{ ['--tc' as string]: 'var(--warn)' }}>
              <h4>Гиперболический</h4>
              <p>
                все <M>{tex`\alpha_i\ne0`}</M>, но <b>разных знаков</b>
              </p>
              <p>
                <M>{tex`u_{tt}-a^2u_{xx}=0`}</M>
              </p>
            </div>
            <div className={s.typeCard} style={{ ['--tc' as string]: 'var(--example)' }}>
              <h4>Параболический</h4>
              <p>
                хотя бы одно <M>{tex`\alpha_k=0`}</M>
              </p>
              <p>
                <M>{tex`u_t-a^2u_{xx}=0`}</M>
              </p>
            </div>
          </div>
        </Thm>
        <Thesis title="Как это считать на практике">
          <p>
            Коэффициенты <M>{tex`a_{ij}`}</M> образуют симметричную матрицу. Её канонический вид определяется{' '}
            <b>знаками собственных значений</b> (закон инерции): все одного знака → эллиптическое; есть нулевое →
            параболическое; разных знаков без нулей → гиперболическое. Для двух переменных
          </p>
          <MB>{tex`A u_{xx}+2B u_{xy}+C u_{yy}+\ldots=f:\qquad \Delta=B^2-AC\ \begin{cases}<0 &\text{эллиптическое}\\=0&\text{параболическое}\\>0&\text{гиперболическое}\end{cases}`}</MB>
          <p>(как у кривых 2-го порядка: эллипс, парабола, гипербола — отсюда и названия.)</p>
        </Thesis>
        <Example title="Тип зависит от точки: уравнение Трикоми">
          <p>
            <M>{tex`y\,u_{xx}+u_{yy}=0`}</M>: <M>{tex`A=y,\ B=0,\ C=1`}</M>, <M>{tex`\Delta=-y`}</M>. При{' '}
            <M>{tex`y>0`}</M> — эллиптическое, при <M>{tex`y<0`}</M> — гиперболическое, на <M>{tex`y=0`}</M> —
            параболическое. Поэтому в лекции тип определяется <b>«в точке x»</b>.
          </p>
        </Example>
        <Analogy
          title="Классификация как функция"
          csharp={`enum PdeType { Elliptic, Parabolic, Hyperbolic }

// A·u_xx + 2B·u_xy + C·u_yy + ... = f  (коэффициенты в конкретной точке)
PdeType Classify(double A, double B, double C, double eps = 1e-12)
{
    double d = B * B - A * C;
    return Math.Abs(d) < eps ? PdeType.Parabolic
         : d < 0            ? PdeType.Elliptic
         :                    PdeType.Hyperbolic;
}

// Практика 2: y_t − 2·y_xx: переменные (x, t): A = −2, B = 0, C = 0
Classify(-2, 0, 0);   // Parabolic`}
        />
      </Section>

      <Section title="3 Три классических уравнения математической физики">
        <p>
          При <M>{tex`\rho(x)>0,\ k(x)>0,\ q(x)\ge0`}</M> (<M>{tex`\rho`}</M> — плотность/теплоёмкость,{' '}
          <M>{tex`k`}</M> — проводимость, <M>{tex`F`}</M> — источники):
        </p>
        <table>
          <thead>
            <tr>
              <th>Уравнение</th>
              <th>Процесс</th>
              <th>Тип</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <M>{tex`\rho\,u_{tt}=\operatorname{div}(k\operatorname{grad}u)-qu+F(x,t)`}</M> (2.5)
              </td>
              <td>колебания (струна, мембрана, звук)</td>
              <td>гиперболическое</td>
            </tr>
            <tr>
              <td>
                <M>{tex`\rho\,u_t=\operatorname{div}(k\operatorname{grad}u)-qu+F(x,t)`}</M> (2.6)
              </td>
              <td>диффузия, теплопроводность</td>
              <td>параболическое</td>
            </tr>
            <tr>
              <td>
                <M>{tex`-\operatorname{div}(k\operatorname{grad}u)+qu=F(x)`}</M> (2.7)
              </td>
              <td>стационарные процессы (установившаяся температура, электростатика)</td>
              <td>эллиптическое</td>
            </tr>
          </tbody>
        </table>
        <Thesis title="Физическая интуиция типов">
          <ul>
            <li>
              <b>Гиперболическое</b> — возмущения бегут с конечной скоростью, «помнят» начальную форму (волна).
            </li>
            <li>
              <b>Параболическое</b> — возмущение мгновенно чувствуется везде, но затухает и сглаживается
              (тепло).
            </li>
            <li>
              <b>Эллиптическое</b> — времени нет, состояние равновесия; значение в точке зависит от всей
              границы сразу.
            </li>
          </ul>
        </Thesis>
        <Note>
          При <M>{tex`k=\text{const}`}</M>: <M>{tex`\operatorname{div}(k\operatorname{grad}u)=k\Delta u=k(u_{xx}+u_{yy}+u_{zz})`}</M>.
          Так (2.6) превращается в привычное <M>{tex`u_t=a^2u_{xx}`}</M>.
        </Note>
      </Section>

      <Section title="4 Постановка задач: начальные и граничные условия">
        <p>
          Пусть <M>{tex`G\subset\mathbb{R}^n`}</M> — область, где идёт процесс, <M>{tex`S`}</M> — её граница.
        </p>
        <div className={s.typeGrid}>
          <div className={s.typeCard} style={{ ['--tc' as string]: 'var(--def)' }}>
            <h4>Задача Коши</h4>
            <p>
              Гиперб./параб. уравнения. Только <b>начальные</b> условия, <M>{tex`G=\mathbb{R}^n`}</M>, границы нет.
            </p>
          </div>
          <div className={s.typeCard} style={{ ['--tc' as string]: 'var(--thm)' }}>
            <h4>Краевая задача</h4>
            <p>
              Эллиптические уравнения. Только <b>граничные</b> условия на <M>{tex`S`}</M>, начальных нет (нет
              времени).
            </p>
          </div>
          <div className={s.typeCard} style={{ ['--tc' as string]: 'var(--example)' }}>
            <h4>Смешанная (начально-краевая)</h4>
            <p>
              Гиперб./параб. уравнения. <b>И начальные, и граничные</b> условия, <M>{tex`G\ne\mathbb{R}^n`}</M>.
            </p>
          </div>
        </div>
        <Erratum>
          В лекции про краевую задачу написано «задаются граничные условия на границе S, начальные условия». По
          смыслу: <b>начальные условия не задаются</b>.
        </Erratum>
        <Extra title="Типы граничных условий (классика, на экзамене спрашивают)">
          <MB>{tex`\begin{aligned}
&\text{I род (Дирихле):} && u|_S=\mu(x,t) &&\text{задана температура на границе}\\
&\text{II род (Нейман):} && \tfrac{\partial u}{\partial n}\big|_S=\nu(x,t) &&\text{задан поток}\\
&\text{III род (Робен):} && \left(\tfrac{\partial u}{\partial n}+h u\right)\big|_S=\chi(x,t) &&\text{теплообмен со средой}
\end{aligned}`}</MB>
          <p>
            Для гиперболического уравнения нужны <b>два</b> начальных условия (<M>{tex`u|_{t=0}`}</M> и{' '}
            <M>{tex`u_t|_{t=0}`}</M> — положение и скорость), для параболического — <b>одно</b> (
            <M>{tex`u|_{t=0}`}</M>).
          </p>
        </Extra>
      </Section>

      <Section title="5 Корректность по Адамару">
        <Def title="Корректно поставленная задача">
          <ol>
            <li>
              решение <b>существует</b> в некотором классе функций <M>{tex`M_1`}</M>;
            </li>
            <li>
              решение <b>единственно</b> в некотором классе <M>{tex`M_2`}</M>;
            </li>
            <li>
              решение <b>непрерывно зависит</b> от данных (начальных и граничных условий, правой части,
              коэффициентов).
            </li>
          </ol>
          Множество <M>{tex`M_1\cap M_2`}</M> называется <b>классом корректности</b>.
        </Def>
        <Thesis>
          Пункт 3 — самый «инженерный»: данные измерены с погрешностью, и малая ошибка во входе не должна давать
          большую ошибку в ответе. Иначе задача <b>некорректна</b> — так бывает с обратными задачами (Раздел 3
          программы) и требует регуляризации.
        </Thesis>
        <Analogy title="Корректность = хороший контракт функции">
          <p>
            Существование — функция не бросает исключение. Единственность — детерминирована (одни входные данные →
            один ответ). Устойчивость — небольшое изменение аргумента не даёт «взрыва» результата (как численная
            устойчивость алгоритма в Разделе 4). Вычисление <code>tan(x)</code> около <code>π/2</code> — пример
            плохой обусловленности.
          </p>
        </Analogy>
        <Erratum>В лекции класс корректности записан как «M ∩ M1»; правильно <M>{tex`M_1\cap M_2`}</M>.</Erratum>
      </Section>

      <Section title="6 Примеры моделей из лекции">
        <Sub title="1) Колебания трубопровода (краевая задача)">
          <MB>{tex`Mw_{tt}+Dw_{xxxx}+\xi w_{xxxxt}-\eta w_{xxtt}+\alpha w_{xt}+p\,w_{xx}+\gamma w_t(x,t-\tau)+\beta w(x,t-h)=0`}</MB>
          <p>
            <M>{tex`w(x,t)`}</M> — прогиб, концы жёстко закреплены: <M>{tex`w(0,t)=w(1,t)=0`}</M>. Уравнение 5-го
            порядка, с запаздыванием (<M>{tex`t-\tau`}</M>, <M>{tex`t-h`}</M>) — классификация 2-го порядка к нему не
            применяется.
          </p>
        </Sub>
        <Sub title="2) Грунтовые воды (задача Коши, нелинейное уравнение)">
          <MB>{tex`h_t=r\,\bigl[(H+h)h_x\bigr]_x+r\,\bigl[(H+h)h_y\bigr]_y,\quad (x,y)\in\mathbb{R}^2;\qquad h(x,y,0)=h_0(x,y).`}</MB>
          <p>
            Квазилинейное параболическое (коэффициент при старших производных <M>{tex`r(H+h)>0`}</M>). Вся
            плоскость и только начальное условие — задача Коши.
          </p>
        </Sub>
        <Sub title="3) Нелинейная теплопроводность (краевая задача для ОДУ)">
          <MB>{tex`\frac{d}{d\theta}\left(f^m\frac{df}{d\theta}\right)+\beta\theta\frac{df}{d\theta}=0,\quad f(0)=1,\quad \lim_{\theta\to\infty}f(\theta)=M.`}</MB>
          <p>Возникает при поиске автомодельных решений — подстановка сводит УрЧП к ОДУ.</p>
        </Sub>
        <Sub title="4) Скопление амёб (хемотаксис) и 5) «хищник–жертва» с диффузией">
          <p>
            Системы параболических уравнений: концентрации <M>{tex`N(x,t)`}</M>, <M>{tex`\rho(x,t)`}</M> или
            плотности жертвы и хищника <M>{tex`N,M`}</M> с коэффициентами подвижности <M>{tex`D_N\ll D_M`}</M>. Пример
            задачи «реакция–диффузия», где возникают диссипативные структуры (Раздел 3 программы).
          </p>
        </Sub>
      </Section>

      <Section id="practice" title="Практическое задание 2">
        <Task
          n="2"
          title={
            <>
              Определить тип уравнения, вид задачи и найти аналитическое решение:
              <MB>{tex`\begin{cases}
\dfrac{\partial y}{\partial t}-2\dfrac{\partial^2 y}{\partial x^2}=2t+2e^{t}\sin x, & x\in[0,\pi],\ t\in(0,1],\\[4pt]
y(x,0)=\sin x, & x\in[0,\pi],\\
y(0,t)=t^2,\quad y(\pi,t)=t^2.
\end{cases}`}</MB>
            </>
          }
        >
          <Sub title="Шаг 1. Тип уравнения">
            <p>
              Переменные <M>{tex`(x,t)`}</M>. Старшая часть: <M>{tex`-2y_{xx}`}</M>, т.е.{' '}
              <M>{tex`A=-2`}</M> (при <M>{tex`y_{xx}`}</M>), <M>{tex`B=0`}</M>, <M>{tex`C=0`}</M> (нет{' '}
              <M>{tex`y_{tt}`}</M>).
            </p>
            <MB>{tex`\Delta=B^2-AC=0-(-2)\cdot0=0\ \Rightarrow\ \textbf{параболическое}`}</MB>
            <p>
              Через квадратичную форму: <M>{tex`Q=-2\lambda_1^2+0\cdot\lambda_2^2`}</M>, один коэффициент равен нулю
              — параболическое. Это уравнение теплопроводности с <M>{tex`a^2=2`}</M>.
            </p>
          </Sub>
          <Sub title="Шаг 2. Вид задачи">
            <p>
              Задано начальное условие (<M>{tex`t=0`}</M>) и граничные условия на обоих концах отрезка — это{' '}
              <b>смешанная (начально-краевая) задача</b> с граничными условиями I рода.
            </p>
          </Sub>
          <Sub title="Шаг 3. Сводим к однородным граничным условиям">
            <p>
              Граничные условия неоднородны (<M>{tex`t^2`}</M>). Возьмём функцию, которая им удовлетворяет:{' '}
              <M>{tex`w(x,t)=t^2`}</M>, и ищем <M>{tex`y=t^2+v(x,t)`}</M>. Подставляем:
            </p>
            <MB>{tex`\underbrace{2t}_{(t^2)_t}+v_t-2v_{xx}=2t+2e^t\sin x\ \Rightarrow\ v_t-2v_{xx}=2e^t\sin x,`}</MB>
            <MB>{tex`v(0,t)=v(\pi,t)=0,\qquad v(x,0)=\sin x-0=\sin x.`}</MB>
          </Sub>
          <Sub title="Шаг 4. Метод Фурье (разложение по собственным функциям)">
            <p>
              Для оператора <M>{tex`\frac{d^2}{dx^2}`}</M> с условиями <M>{tex`v(0)=v(\pi)=0`}</M> собственные функции{' '}
              <M>{tex`\sin nx`}</M>, <M>{tex`\lambda_n=-n^2`}</M> (спектр из Л1!). Ищем{' '}
              <M>{tex`v=\sum_{n\ge1}T_n(t)\sin nx`}</M>. Правая часть и начальное условие содержат только{' '}
              <M>{tex`\sin x`}</M>, поэтому:
            </p>
            <MB>{tex`n=1:\ T_1'+2T_1=2e^t,\ T_1(0)=1;\qquad n\ge2:\ T_n'+2n^2T_n=0,\ T_n(0)=0\ \Rightarrow\ T_n\equiv0.`}</MB>
          </Sub>
          <Sub title="Шаг 5. Решаем ОДУ для T₁">
            <p>
              Частное решение ищем в виде <M>{tex`ce^t`}</M>: <M>{tex`c+2c=2\Rightarrow c=\frac23`}</M>. Общее:{' '}
              <M>{tex`T_1=\frac23e^t+Ce^{-2t}`}</M>. Из <M>{tex`T_1(0)=1`}</M>: <M>{tex`C=\frac13`}</M>.
            </p>
          </Sub>
          <Answer>
            <p>
              Уравнение <b>параболическое</b>, задача <b>смешанная (начально-краевая)</b>.
            </p>
            <MB>{tex`y(x,t)=t^2+\left(\frac{2}{3}e^{t}+\frac{1}{3}e^{-2t}\right)\sin x.`}</MB>
          </Answer>
          <Sub title="Проверка (верификация аналитического решения)">
            <MB>{tex`\begin{aligned}
y_t&=2t+\left(\tfrac23e^t-\tfrac23e^{-2t}\right)\sin x,\qquad y_{xx}=-\left(\tfrac23e^t+\tfrac13e^{-2t}\right)\sin x,\\
y_t-2y_{xx}&=2t+\left(\tfrac23e^t-\tfrac23e^{-2t}+\tfrac43e^t+\tfrac23e^{-2t}\right)\sin x=2t+2e^t\sin x\ \checkmark\\
y(x,0)&=0+(\tfrac23+\tfrac13)\sin x=\sin x\ \checkmark,\qquad y(0,t)=y(\pi,t)=t^2+0=t^2\ \checkmark
\end{aligned}`}</MB>
          </Sub>
          <Plot
            title="Профили решения y(x, t) в разные моменты времени"
            xLabel="x"
            yLabel="y"
            series={curves}
            xTicks={[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI].map((v) => +v.toFixed(2))}
          />
          <p>
            Видно: концы поднимаются как <M>{tex`t^2`}</M>, а «горб» <M>{tex`\sin x`}</M> растёт под действием
            источника <M>{tex`2e^t\sin x`}</M> (компонента <M>{tex`\frac13e^{-2t}`}</M> — затухающая «память»
            начального условия, типичная для параболических задач).
          </p>
          <Analogy
            title="Проверка решения в коде — это верификация (Раздел 4)"
            csharp={`double Y(double x, double t) => t*t + (2.0/3*Math.Exp(t) + 1.0/3*Math.Exp(-2*t)) * Math.Sin(x);

// невязка уравнения конечными разностями: должна быть ≈ 0 (порядка h²)
double Residual(double x, double t, double h = 1e-4)
{
    double yt  = (Y(x, t + h) - Y(x, t - h)) / (2 * h);
    double yxx = (Y(x + h, t) - 2 * Y(x, t) + Y(x - h, t)) / (h * h);
    return yt - 2 * yxx - (2 * t + 2 * Math.Exp(t) * Math.Sin(x));
}

var maxRes = Enumerable.Range(1, 19)
    .SelectMany(i => Enumerable.Range(1, 9),
                (i, j) => Math.Abs(Residual(Math.PI * i / 20, j / 10.0)))
    .Max();`}
            sql={`-- таблица решения на сетке (PostgreSQL)
SELECT round(x::numeric, 3) AS x,
       t,
       t^2 + (2.0/3*exp(t) + 1.0/3*exp(-2*t)) * sin(x) AS y
FROM generate_series(0, pi(), pi()/8)  AS x,
     generate_series(0, 1, 0.25)       AS t
ORDER BY t, x;`}
          />
        </Task>
        <Compare
          leftTitle="Вариант 1 (для сравнения)"
          left={
            <p>
              <M>{tex`y_t-y_{xx}=\ldots`}</M> → <M>{tex`T_1'+T_1=2e^t`}</M>,{' '}
              <M>{tex`y=t^2+e^t\sin x`}</M> (здесь <M>{tex`C=0`}</M>).
            </p>
          }
          rightTitle="Вариант 2 (ваш)"
          right={
            <p>
              <M>{tex`y_t-2y_{xx}=\ldots`}</M> → <M>{tex`T_1'+2T_1=2e^t`}</M>,{' '}
              <M>{tex`y=t^2+(\frac23e^t+\frac13e^{-2t})\sin x`}</M>.
            </p>
          }
        />
        <Warn title="Типичная ошибка">
          Не забыть, что после замены <M>{tex`y=t^2+v`}</M> слагаемое <M>{tex`2t`}</M> в правой части{' '}
          <b>сокращается</b> с <M>{tex`(t^2)_t`}</M>, а у <M>{tex`v`}</M> начальное условие — {' '}
          <M>{tex`\sin x-w(x,0)`}</M>.
        </Warn>
      </Section>

      <Section title="Опечатки лекции 2">
        <table className={s.errTable}>
          <tbody>
            <tr>
              <td>(2.4)</td>
              <td>
                <M>{tex`\sum\alpha_i\mu_j^2`}</M> → <M>{tex`\sum\alpha_i\mu_i^2`}</M>
              </td>
            </tr>
            <tr>
              <td>с. 3</td>
              <td>«в точке xDO» — сбой кодировки, читать «в точке <M>{tex`x\in D`}</M>»</td>
            </tr>
            <tr>
              <td>(2.5)–(2.7)</td>
              <td>
                не закрыта скобка: <M>{tex`\operatorname{div}(k\operatorname{grad}u)`}</M>
              </td>
            </tr>
            <tr>
              <td>с. 4</td>
              <td>
                <M>{tex`G\in\mathbb{R}^n`}</M> → <M>{tex`G\subset\mathbb{R}^n`}</M>
              </td>
            </tr>
          </tbody>
        </table>
      </Section>
    </>
  )
}
