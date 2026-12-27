import type { ReviewKey } from '../reviews.ts'

// Общие обозначения остаются в словаре. Внутри смешанных тем выбираем
// конкретные записи, поскольку, например, Δx имеет несколько значений.
type Selection = Record<string, true | readonly string[]>

const ode = 'ОДУ и устойчивость динамики'
const numerical = 'Нелинейные системы и численное интегрирование'
const experiment = 'Вычислительный эксперимент'
const linear = 'Линейная алгебра'
const tex = String.raw

export const reviewNotation: Record<ReviewKey, Selection> = {
  processes: {
    'Случайные процессы и цепи Маркова': true,
    'Оценки и проверка гипотез': [
      tex`\theta`,
      tex`\hat\theta`,
      tex`\hat p`,
      'L(p)',
      tex`\ell(p)`,
      tex`\gamma`,
      tex`z\sigma/\sqrt n`,
      tex`\bar x\pm z\sigma/\sqrt n`,
      'H_0',
      'H_1',
      tex`\alpha`,
      tex`p\text{-value}`,
    ],
    'Вероятность и статистика': [
      tex`M(X),\ \mathbb E X,\ \mu`,
      tex`D(X),\ \sigma^2`,
      tex`\sigma(X)`,
      'p',
    ],
  },
  systems: {
    [linear]: [tex`Ax=b,\ A=(a_{ij})`, 'A^T', tex`\det A`, 'r=Ax-b', tex`\|r\|_\infty`],
    'Гаусс, прогонка и итерации': [tex`A=LU,\ PA=LU`, 'Lz=b', tex`A=LL^T,\ l_{ij}`],
    [numerical]: [tex`F(x)=0,\ F_i(x)`, tex`J\Delta x=-F`, tex`\tau_k\Delta x`],
    'Многомерный поиск': [
      tex`\nabla f(x)`,
      tex`H_f=\nabla^2 f`,
      tex`H(x_k)p_k=-\nabla f(x_k)`,
      tex`\mathrm{BFGS}`,
      tex`\mathrm{DFP}`,
      'Hy=s',
    ],
    'Ограничения, проекция и штрафы': [tex`\mathcal L(x,\lambda)`, tex`\Psi_r,\ r\uparrow\infty`],
  },
  analysis: {
    'Приближение функций': [
      'x_j',
      'y_j=f(x_j)',
      'h',
      'S(x)',
      "S'",
      "S''",
      tex`f[x_0,\ldots,x_k]`,
      tex`\sum_i r_i^2`,
    ],
    [numerical]: [
      'x_i=a+ih',
      'f_i=f(x_i)',
      tex`\sum_i w_i f(x_i)`,
      'h(f_0+f_n)/2',
      tex`\tfrac h3(1,4,2,\ldots,4,1)`,
      '2n-1',
      tex`(b-a)\bar f_N`,
      tex`\frac{f(x+h)-f(x-h)}{2h}`,
    ],
    [experiment]: ['O(h^p)'],
  },
  'ode-schemes': {
    [ode]: [
      tex`y'=f(t,y),\ y(t_0)=y_0`,
      'h',
      'y_n',
      'f_n',
      'X_n',
      'y_{n+1}=y_n+hf_n',
      tex`k_1,\ k_2,\ k_3,\ k_4`,
      tex`\tfrac h6(k_1+2k_2+2k_3+k_4)`,
      tex`\tfrac h2(3f_n-f_{n-1})`,
      tex`\mathrm{BDF}`,
    ],
    'Сетки и разностные схемы': true,
    [experiment]: ['O(h^p)'],
  },
  models: {
    'Физические модели и обратные задачи': true,
    'Анализ и УрЧП': [
      tex`\frac{\partial u}{\partial t},\ u_t`,
      tex`\operatorname{div} \vec F`,
      tex`\Delta u = \nabla^2 u`,
      'u_t=a^2u_{xx}',
    ],
  },
  'nonlinear-dynamics': {
    [ode]: [
      tex`\dot x=f(x)`,
      'f(x^*)=0',
      tex`J_{ij}=\partial F_i/\partial x_j`,
      tex`\operatorname{Re}\lambda_i<0`,
      tex`\varepsilon,\ \delta,\ \|x(t)-x^*\|`,
      'V(x)',
      tex`\dot u=u^2`,
      't_*=1/u_0',
    ],
    [linear]: [tex`\lambda_i`, tex`\det(A-\lambda I)=0`],
  },
  programs: {
    [experiment]: [
      'O(n)',
      'O(n^2)',
      'O(n^3)',
      tex`\mathrm{nnz}`,
      tex`O(\mathrm{nnz})`,
      tex`\mathrm{CRS},\ \mathrm{CSR}`,
      tex`\mathrm{CCS},\ \mathrm{CSC}`,
      tex`\texttt{values}`,
      tex`\texttt{col}`,
      tex`\texttt{row\_ptr}`,
      tex`\mathrm{OpenMP}`,
      tex`\mathrm{MPI}`,
      tex`\mathrm{CPU}`,
      tex`\mathrm{GPU}`,
      tex`\mathrm{CUDA}`,
      tex`\mathrm{OpenCL}`,
      tex`\mathrm{SIMD}`,
      tex`\mathrm{PLINQ}`,
      'S_p=T_1/T_p',
      'E_p=S_p/p',
      tex`S_p\le1/(s+(1-s)/p)`,
      tex`\mathrm{BLAS}`,
      tex`\mathrm{LAPACK}`,
      tex`\mathrm{PETSc}`,
      tex`\text{ООП}`,
      tex`\text{ППП}`,
    ],
    [ode]: ['y_{n+1}=y_n+hf_n'],
  },
  experiment: {
    [linear]: [tex`Ax=b,\ A=(a_{ij})`, 'r=Ax-b', tex`\|r\|_\infty`, tex`\operatorname{cond}(A)`],
    [experiment]: ['O(h^p)', tex`\Delta x`, tex`\delta x`, tex`\varepsilon_{\rm mach}`],
    'Сетки и разностные схемы': [tex`G(k),\ u_j^n=G^ne^{ikjh}`],
  },
}
