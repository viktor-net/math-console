import { direct, implementation, analogy, type Group } from './types.ts'

export const basics: Group[] = [
  {
    title: 'Логика и кванторы',
    sources: [1, 'exam', 'base'],
    rows: [
      [
        '\\forall x',
        'для любого x',
        'Квантор всеобщности означает, что условие выполнено для каждого x из заданной области.',
        direct(
          'xs.All(p)',
          { input: 'IEnumerable<T> xs', operation: 'Func<T, bool> p' },
          'bool',
          'NOT EXISTS (SELECT 1 FROM xs WHERE NOT p)',
          'На пустой последовательности условие выполнено для всех элементов.',
        ),
      ],
      [
        '\\exists x',
        'существует x',
        'Квантор существования означает, что хотя бы один x из заданной области удовлетворяет условию.',
        direct(
          'xs.Any(p)',
          { input: 'IEnumerable<T> xs', operation: 'Func<T, bool> p' },
          'bool',
          'EXISTS (SELECT 1 FROM xs WHERE p)',
        ),
      ],
      [
        '\\exists!\\,x',
        'существует ровно один',
        'Существует ровно один x, для которого условие выполнено.',
        implementation(
          'xs.Count(p) == 1',
          { input: 'IEnumerable<T> xs', operation: 'Func<T, bool> p' },
          'bool',
          '(SELECT COUNT(*) FROM xs WHERE p) = 1',
          'Count возвращает int, а сравнение даёт bool.',
        ),
      ],
      [
        'A \\Rightarrow B',
        'из A следует B',
        'Импликация означает, что из истинности A следует истинность B.',
        implementation(
          '!a || b',
          'bool a, bool b',
          'bool',
          'NOT a OR b',
          'Ложно только при истинном a и ложном b.',
        ),
      ],
      [
        'A \\Leftrightarrow B',
        'A тогда и только тогда, когда B',
        'Высказывания равносильны, если при любых допустимых значениях переменных они одновременно истинны или одновременно ложны.',
        direct('a == b', 'bool a, bool b', 'bool', 'a = b'),
      ],
      [
        '\\wedge,\\ \\vee,\\ \\neg',
        'и, или, не',
        '«И» требует истинности обоих высказываний, «или» — хотя бы одного. Отрицание меняет значение истинности на противоположное.',
        {
          ...direct('a && b', 'bool a, bool b', 'bool', 'a AND b'),
          variants: [
            direct('a || b', 'bool a, bool b', 'bool', 'a OR b'),
            direct('!a', 'bool a', 'bool', 'NOT a'),
          ],
        },
      ],
      [
        '\\overset{def}{=},\\ :=',
        'по определению равно',
        'Выражение справа задаёт смысл нового обозначения слева.',
        analogy('var x = a + b;', 'double a, double b', 'double', 'a + b AS x', 'Вводим имя для суммы.'),
      ],
      [
        '\\overset{\\mathrm{def}}{\\Longleftrightarrow}',
        'по определению равносильно',
        'Правая часть раскрывает смысл левой. Оба утверждения равносильны.',
        {
          ...analogy(
            'bool IsEven(int n) => n % 2 == 0;',
            'int n',
            'bool',
            'n % 2 = 0 AS is_even',
            'Определяем чётность через делимость на два.',
          ),
          also: 'определение iff',
        },
      ],
      [
        '\\exists N:\\ \\forall n>N',
        'найдётся порог, после которого для всех эн',
        'Один порог N подходит для всех n > N. Для каждого такого n должно выполняться условие P(n).',
        {
          ...analogy(
            'bounds.Any(N => indices.Where(n => n > N).All(p))',
            { input: 'int[] bounds, int[] indices', operation: 'Func<int, bool> p' },
            'bool',
            'EXISTS (SELECT 1 FROM bounds b WHERE NOT EXISTS (SELECT 1 FROM terms t WHERE t.n > b.n AND NOT t.p))',
            'Проверяем только заданные индексы. Берите пороги ниже последнего индекса, иначе All на пустом хвосте даст true. Для бесконечной последовательности нужно доказательство.',
          ),
          also: 'порядок кванторов',
        },
      ],
      [
        '\\therefore,\\ \\blacksquare',
        'следовательно, конец доказательства',
        'Первым знаком отмечают вывод, квадратом завершают доказательство.',
        {
          ...analogy(
            '// Следовательно, A ⊆ B. Конец доказательства.',
            '—',
            '—',
            '-- Следовательно, A ⊆ B. Конец доказательства.',
            'Пометки в доказательстве выполняют роль комментариев.',
          ),
          also: 'что и требовалось доказать ч. т. д.',
        },
      ],
      [
        '\\longrightarrow,\\ \\Longrightarrow,\\ \\leftrightarrow',
        'переходит в, влечёт, переход в обе стороны',
        'Обычная стрелка в пределе означает стремление, в записи отображения указывает множество значений. Двойная стрелка передаёт логическое следствие.',
        {
          ...analogy(
            'x => x * x',
            '—',
            'Func<double, double>',
            'x * x AS y',
            'Функция из ℝ в ℝ возводит аргумент в квадрат. В записи предела стрелка означает стремление.',
          ),
          also: '→ ⟶ ⟹ ↔',
          variants: [
            implementation('!a || b', 'bool a, bool b', 'bool', 'NOT a OR b', 'Логическое следствие.'),
            direct('a == b', 'bool a, bool b', 'bool', 'a = b', 'Равносильность утверждений.'),
          ],
        },
      ],
      [
        '\\checkmark,\\ \\underbrace{x+y}_{z}',
        'проверено, под фигурной скобкой',
        'Галочка отмечает успешную подстановку. Подпись под скобкой поясняет значение фрагмента формулы.',
        {
          ...analogy(
            'Debug.Assert(ok);',
            'bool ok',
            'void',
            'CHECK (ok)',
            'В отладочной сборке проверяем условие. В SQL задаём ограничение для строк.',
          ),
          variants: [
            analogy(
              'var z = x + y;',
              'double x, double y',
              'double',
              'x + y AS z',
              'Подпись под скобкой даёт имя сумме.',
            ),
          ],
        },
      ],
    ],
  },
  {
    title: 'Множества',
    sources: [1, 3, 'base'],
    rows: [
      [
        'x \\in A',
        'икс принадлежит A',
        'Запись означает, что x является элементом множества A.',
        direct('A.Contains(x)', 'HashSet<T> A, T x', 'bool', 'x IN (SELECT x FROM a)'),
      ],
      [
        'x\\notin A',
        'икс не принадлежит а',
        'Элемент x отсутствует в A.',
        {
          ...implementation('!A.Contains(x)', 'HashSet<T> A, T x', 'bool', 'x NOT IN (SELECT x FROM a)'),
          also: 'не элемент',
        },
      ],
      [
        'A \\subset B',
        'а содержится в бэ',
        'Множество A называют подмножеством B, если каждый элемент A принадлежит B. В лекции 1 допускается равенство. В других источниках этот знак бывает строгим.',
        implementation(
          '!A.Except(B).Any()',
          'HashSet<T> A, HashSet<T> B',
          'bool',
          'NOT EXISTS (TABLE a EXCEPT TABLE b)',
        ),
      ],
      [
        'A\\subseteq B,\\ B\\supseteq A',
        'а включено в бэ, бэ содержит а',
        'Каждый элемент A принадлежит B. Оба знака допускают совпадение множеств.',
        {
          ...direct(
            'A.IsSubsetOf(B)',
            'HashSet<T> A, HashSet<T> B',
            'bool',
            'NOT EXISTS (TABLE a EXCEPT TABLE b)',
          ),
          also: 'subset superset подмножество включение надмножество',
          variants: [
            direct(
              'B.IsSupersetOf(A)',
              'HashSet<T> A, HashSet<T> B',
              'bool',
              'NOT EXISTS (TABLE a EXCEPT TABLE b)',
              'Та же проверка со стороны B.',
            ),
          ],
        },
      ],
      [
        'A\\nsubseteq B',
        'а не является подмножеством бэ',
        'В A нашёлся хотя бы один элемент, которого нет в B. Это контрпример к включению A ⊆ B.',
        {
          ...implementation(
            '!A.IsSubsetOf(B)',
            'HashSet<T> A, HashSet<T> B',
            'bool',
            'EXISTS (TABLE a EXCEPT TABLE b)',
          ),
          also: 'отрицание включения',
          variants: [
            implementation(
              'A.Any(x => !B.Contains(x))',
              'HashSet<T> A, HashSet<T> B',
              'bool',
              undefined,
              'Для пустого A такого элемента нет, поэтому результат false.',
            ),
          ],
        },
      ],
      [
        'A\\subsetneq B',
        'а строго содержится в бэ',
        'Все элементы A входят в B, и в B есть хотя бы один элемент вне A.',
        {
          ...direct(
            'A.IsProperSubsetOf(B)',
            'HashSet<T> A, HashSet<T> B',
            'bool',
            'NOT EXISTS (TABLE a EXCEPT TABLE b) AND EXISTS (TABLE b EXCEPT TABLE a)',
            'Если A и B равны, результат false.',
          ),
          also: 'собственное подмножество строгое включение proper subset',
        },
      ],
      [
        'A\\supsetneq B',
        'а строго содержит бэ',
        'Все элементы B входят в A, и в A есть хотя бы один элемент вне B.',
        direct(
          'A.IsProperSupersetOf(B)',
          'HashSet<T> A, HashSet<T> B',
          'bool',
          'NOT EXISTS (TABLE b EXCEPT TABLE a) AND EXISTS (TABLE a EXCEPT TABLE b)',
        ),
      ],
      [
        'A \\cup B',
        'A объединение B',
        'Объединение состоит из всех элементов, которые принадлежат хотя бы одному из множеств A и B.',
        direct('A.Union(B)', 'HashSet<T> A, HashSet<T> B', 'IEnumerable<T>', 'TABLE a UNION TABLE b'),
      ],
      [
        'A \\cap B',
        'A пересечение B',
        'Пересечение состоит из элементов, которые принадлежат обоим множествам.',
        direct(
          'A.Intersect(B)',
          'HashSet<T> A, HashSet<T> B',
          'IEnumerable<T>',
          'TABLE a INTERSECT TABLE b',
        ),
      ],
      [
        'A \\setminus B',
        'A минус B',
        'Разность состоит из тех элементов A, которые не принадлежат B.',
        direct('A.Except(B)', 'HashSet<T> A, HashSet<T> B', 'IEnumerable<T>', 'TABLE a EXCEPT TABLE b'),
      ],
      [
        'A\\triangle B,\\ A\\oplus B',
        'симметрическая разность а и бэ',
        'Симметрическая разность состоит из элементов, которые принадлежат ровно одному из множеств.',
        {
          ...direct(
            'A.SymmetricExceptWith(B)',
            'HashSet<T> A, HashSet<T> B',
            'void',
            '(TABLE a EXCEPT TABLE b) UNION (TABLE b EXCEPT TABLE a)',
            'Изменяет A. Если нужно сохранить A, работайте с копией или выберите вариант LINQ.',
          ),
          also: 'AΔB A\\Delta B исключающее или XOR A ÷ B',
          variants: [
            implementation(
              'A.Except(B).Union(B.Except(A))',
              'HashSet<T> A, HashSet<T> B',
              'IEnumerable<T>',
              undefined,
              'LINQ сохраняет оба исходных множества.',
            ),
            implementation(
              'U.Where(x => A.Contains(x) ^ B.Contains(x))',
              'HashSet<T> U, HashSet<T> A, HashSet<T> B',
              'IEnumerable<T>',
              undefined,
              'Для x из универсума U проверяем принадлежность ровно одному множеству.',
            ),
          ],
        },
      ],
      [
        '\\bigcup_i A_i,\\ \\bigcap_i A_i',
        'объединение и пересечение по и',
        'В первом случае достаточно принадлежать хотя бы одному множеству семейства, во втором требуется принадлежать всем.',
        {
          ...implementation(
            'U.Where(x => sets.Any(s => s.Contains(x)))',
            'HashSet<T> U, HashSet<T>[] sets',
            'IEnumerable<T>',
            'TABLE a1 UNION TABLE a2 UNION …',
            'Объединение. Элемент встречается хотя бы в одном множестве.',
          ),
          sources: [1, 3, 10, 'base'],
          variants: [
            implementation(
              'U.Where(x => sets.All(s => s.Contains(x)))',
              'HashSet<T> U, HashSet<T>[] sets',
              'IEnumerable<T>',
              'TABLE a1 INTERSECT TABLE a2 INTERSECT …',
              'Пересечение. Элемент встречается в каждом множестве.',
            ),
            implementation(
              'sets.SelectMany(s => s).ToHashSet()',
              'HashSet<T>[] sets',
              'HashSet<T>',
              undefined,
              'Объединение без перебора U. ToHashSet удаляет повторы.',
            ),
          ],
        },
      ],
      [
        'U',
        'универсум',
        'Все объекты, среди которых выбирают элементы в данной задаче.',
        analogy(
          'var U = allItems.ToHashSet();',
          'IEnumerable<T> allItems',
          'HashSet<T>',
          'SELECT DISTINCT x FROM universe',
          'В задаче о студентах группы в U входят все студенты этой группы.',
        ),
      ],
      [
        '\\overline{A}',
        'а с чертой',
        'Дополнение A состоит из всех элементов универсального множества U, которые не принадлежат A. В топологии черта может обозначать замыкание.',
        {
          ...direct(
            'U.Except(A)',
            'HashSet<T> U, HashSet<T> A',
            'IEnumerable<T>',
            'TABLE universe EXCEPT TABLE a',
            'Дополнение относительно U.',
          ),
          also: 'Aᶜ',
        },
      ],
      [
        '\\varnothing',
        'пустое множество',
        'Множество без элементов. Запись {0} содержит один элемент.',
        {
          ...direct(
            'Enumerable.Empty<T>()',
            '—',
            'IEnumerable<T>',
            'SELECT x FROM universe WHERE FALSE',
          ),
          also: 'ø',
          sources: [1, 3, 10, 'base'],
        },
      ],
      [
        '\\{x \\mid P(x)\\}',
        'множество иксов, для которых выполнено пэ от икс',
        'Множество состоит из всех x, для которых верно условие P(x). Черта отделяет условие отбора.',
        {
          ...direct(
            'U.Where(P)',
            { input: 'HashSet<T> U', operation: 'Func<T, bool> P' },
            'IEnumerable<T>',
            'SELECT x FROM universe WHERE p',
          ),
          also: 'такие что',
        },
      ],
      [
        'A \\times B',
        'A на B',
        'Декартово произведение A и B состоит из всех упорядоченных пар (a, b), где a принадлежит A, а b принадлежит B.',
        implementation(
          'A.SelectMany(a => B, (a, b) => (a, b))',
          'HashSet<T> A, HashSet<K> B',
          'IEnumerable<(T, K)>',
          'SELECT a.x, b.x FROM a CROSS JOIN b',
        ),
      ],
      [
        '2^A,\\ P(A)',
        'булеан а',
        'Множество всех подмножеств A. Если в A ровно n элементов, подмножеств 2ⁿ. В теории вероятностей P(A) имеет другой смысл.',
        {
          ...implementation(
            'A.Aggregate(new[] { new T[0] }, (sets, x) => sets.Concat(sets.Select(s => s.Append(x).ToArray())).ToArray())',
            'HashSet<T> A',
            'T[][]',
            undefined,
            'Начинаем с пустого подмножества. Для каждого x добавляем копии уже полученных подмножеств с x. Только для малых A.',
          ),
          sources: [1, 'base'],
        },
      ],
      [
        '|A|,\\ \\#A',
        'мощность множества а',
        'Число различных элементов конечного множества.',
        {
          ...implementation('A.Distinct().Count()', 'IEnumerable<T> A', 'int', 'COUNT(DISTINCT x)'),
          also: 'cardinality',
        },
      ],
      [
        'A\\supset B,\\ A\\div B',
        'а содержит бэ, симметрическая разность а и бэ',
        'В лекции 1 знак ⊃ указывает обратное включение. Редкая запись A ÷ B в этой же лекции означает элементы ровно одного из двух множеств.',
        {
          ...direct(
            'A.IsSupersetOf(B)',
            'HashSet<T> A, HashSet<T> B',
            'bool',
            'NOT EXISTS (TABLE b EXCEPT TABLE a)',
            'Включение с возможным равенством.',
          ),
          also: 'A÷B',
          variants: [
            direct(
              'A.SymmetricExceptWith(B)',
              'HashSet<T> A, HashSet<T> B',
              'void',
              '(TABLE a EXCEPT TABLE b) UNION (TABLE b EXCEPT TABLE a)',
              'Изменяет A. Если нужно сохранить A, работайте с копией или выберите вариант LINQ.',
            ),
          ],
        },
      ],
    ],
  },
  {
    title: 'Числа, индексы, суммы',
    sources: ['base'],
    rows: [
      [
        '\\mathbb{N},\\ \\mathbb{Z},\\ \\mathbb{Q},\\ \\mathbb{R},\\ \\mathbb{C}',
        'эн, зет, ку, эр, цэ',
        'Натуральные, целые, рациональные, вещественные и комплексные числа. Принадлежность нуля к ℕ зависит от соглашения.',
        {
          ...analogy(
            '(0u, -1, (1, 3), Math.PI, Complex.ImaginaryOne)',
            '—',
            '(uint, int, (int, int), double, Complex)',
            undefined,
            'Примеры в том же порядке. Здесь 0 ∈ ℕ, дробь задана парой чисел. У машинных типов есть ограничения по диапазону или точности.',
          ),
          also: 'N Z Q R C',
        },
      ],
      [
        '\\mathbb{R}^n',
        'эр эн',
        'Векторы из n вещественных чисел. В коде массив хранит приближённые значения координат.',
        {
          ...analogy('new double[n]', 'int n', 'double[]', undefined, 'Один вектор из n нулей.'),
          also: 'R^n Rn',
        },
      ],
      [
        'x_i,\\ a_{ij}',
        'икс с индексом и, а с двумя индексами и, жэ',
        'Нижний индекс задаёт номер компоненты. В матрице сначала указывают строку, затем столбец.',
        {
          ...direct('x[i]', 'double[] x, int i', 'double'),
          also: 'aᵢⱼ индекс строки столбца',
          variants: [
            direct(
              'a[i, j]',
              'double[,] a, int i, int j',
              'double',
              undefined,
              'В C# первый элемент массива имеет индекс 0.',
            ),
          ],
        },
      ],
      [
        'i=\\overline{1,n}',
        'и от одного до эн',
        'Целые индексы от 1 до n включительно. Черта над парой чисел задаёт диапазон.',
        direct('Enumerable.Range(1, n)', 'int n', 'IEnumerable<int>', 'generate_series(1, n)'),
      ],
      [
        'x^n,\\ x^{(k)},\\ x^{[k]}',
        'икс в степени эн, икс на шаге ка',
        'В первой записи n — показатель степени. В двух следующих записях скобки в верхнем индексе выделяют номер шага итерации. У функции круглые скобки могут указывать порядок производной.',
        {
          ...direct('Math.Pow(x, n)', 'double x, int n', 'double', 'POWER(x, n)', 'Степень.'),
          variants: [
            analogy(
              'steps[k]',
              'double[] steps, int k',
              'double',
              undefined,
              'Значение после k итераций, если начальное хранится в steps[0].',
            ),
          ],
        },
      ],
      [
        'x_0,\\ x_n,\\ x_{n+1}',
        'икс нулевое, энное и следующее',
        'Начальное, текущее и следующее значения при нумерации с нуля.',
        {
          ...direct(
            '(x[0], x[n], x[n + 1])',
            'double[] x, int n',
            '(double, double, double)',
            undefined,
            'Индекс n + 1 должен быть меньше длины массива.',
          ),
          also: 'рекурсия',
        },
      ],
      [
        '\\ldots,\\ \\cdots,\\ \\vdots,\\ \\ddots',
        'многоточие',
        'Продолжение последовательности или повторение элементов по строке, столбцу или диагонали матрицы.',
        analogy(
          'Enumerable.Range(1, n)',
          'int n',
          'IEnumerable<int>',
          'generate_series(1, n)',
          'Разворачиваем запись 1, 2, …, n по заданному правилу.',
        ),
      ],
      [
        '\\sum_{i=1}^{n} a_i',
        'сумма а с индексом и от одного до эн',
        'Сложить слагаемые по всем указанным индексам.',
        { ...direct('a.Sum()', 'double[] a', 'double', 'COALESCE(SUM(a), 0)'), also: 'Σ' },
      ],
      [
        '\\prod_{i=1}^{n} a_i',
        'произведение а с индексом и от одного до эн',
        'Перемножить множители по всем указанным индексам.',
        implementation(
          'a.Aggregate(1.0, (p, x) => p * x)',
          'double[] a',
          'double',
          undefined,
          'Для пустой последовательности произведение равно 1.',
        ),
      ],
      [
        '\\sum_i\\sum_j a_{ij}',
        'двойная сумма',
        'Для каждого i суммируют по j, затем складывают результаты по i.',
        implementation(
          'a.Sum(row => row.Sum())',
          'double[][] a',
          'double',
          'SUM(aij)',
          'Сначала суммируем по строкам, затем складываем результаты.',
        ),
      ],
      [
        '\\sum_{j\\ne i} a_j',
        'сумма по жэ, не равным и',
        'Слагаемое с j = i пропускают. То же правило действует под знаком произведения.',
        implementation(
          'a.Where((x, j) => j != i).Sum()',
          'double[] a, int i',
          'double',
          'COALESCE(SUM(a) FILTER (WHERE j <> i), 0)',
        ),
      ],
      [
        '\\max_{t\\in[a,b]} f(t)',
        'максимум эф на отрезке',
        'Наибольшее достигнутое значение. Программный пример перебирает только заданные точки.',
        analogy(
          'ts.Max(f)',
          { input: 'double[] ts', operation: 'Func<double, double> f' },
          'double',
          'MAX(f)',
          'Для непустой сетки значений t. Между узлами максимум может быть выше.',
        ),
      ],
      [
        '\\sup,\\ \\inf',
        'супремум, инфимум',
        'Супремум — наименьшая из всех верхних границ множества, инфимум — наибольшая из нижних. Они могут не принадлежать самому множеству.',
        {
          ...analogy(
            '(xs.Max(), xs.Min())',
            'double[] xs',
            '(double, double)',
            'MAX(x), MIN(x)',
            'На конечном непустом множестве обе грани достигаются.',
          ),
          also: 'sup inf',
        },
      ],
      [
        '[a,b],\\ (a,b)',
        'отрезок, интервал',
        'Квадратная скобка включает границу, круглая исключает. У бесконечности ставят круглую скобку.',
        {
          ...direct('a <= x && x <= b', 'double a, double x, double b', 'bool', 'x BETWEEN a AND b'),
          variants: [
            direct(
              'a < x && x < b',
              'double a, double x, double b',
              'bool',
              'a < x AND x < b',
              'Открытый интервал.',
            ),
          ],
        },
      ],
      [
        '[a,b),\\ (a,b]',
        'полуинтервалы',
        'Включён только левый или только правый конец. У бесконечности ставят круглую скобку.',
        {
          ...direct('a <= x && x < b', 'double a, double x, double b', 'bool', 'a <= x AND x < b'),
          also: 'полузакрытый',
          variants: [
            direct('a < x && x <= b', 'double a, double x, double b', 'bool', 'a < x AND x <= b'),
          ],
        },
      ],
      [
        '(x,y),\\ (x_1,\\ldots,x_n)',
        'пара, упорядоченная энка',
        'Порядок координат важен. В геометрии так записывают точку, в алгебре — вектор.',
        { ...direct('(x, y)', 'double x, double y', '(double, double)', 'ROW(x, y)'), also: 'кортеж' },
      ],
      [
        'n!',
        'эн факториал',
        'Произведение целых от 1 до n. По определению 0! = 1.',
        {
          ...implementation(
            'Enumerable.Range(1, n).Aggregate(BigInteger.One, (p, i) => p * i)',
            'int n',
            'BigInteger',
            'factorial(n)',
            'Для n ≥ 0. Начальное значение 1 даёт 0! = 1.',
          ),
          also: 'factorial',
        },
      ],
      [
        'C_n^k,\\ \\binom nk',
        'число сочетаний из эн по ка',
        'Число способов выбрать k элементов из n без повторов и без учёта порядка. Равно n! / (k! (n−k)!) при 0 ≤ k ≤ n.',
        {
          ...direct(
            'SpecialFunctions.Binomial(n, k)',
            'int n, int k',
            'double',
            'factorial(n) / (factorial(k) * factorial(n - k))',
            'MathNet. Большие целые могут терять точность при представлении в double.',
          ),
          also: 'биномиальный коэффициент сочетания Cnk',
        },
      ],
      [
        'i^2=-1,\\ a\\pm bi',
        'мнимая единица и, а плюс-минус бэ и',
        'При вещественных a и b получаем комплексно-сопряжённые числа. Буква i здесь не является номером компоненты.',
        {
          ...direct(
            'Complex.ImaginaryOne',
            '—',
            'Complex',
            undefined,
            'Мнимая единица i из System.Numerics.',
          ),
          also: 'комплексные собственные значения',
          variants: [
            direct('i * i == -1', 'Complex i', 'bool', undefined, 'Здесь i = Complex.ImaginaryOne.'),
            direct('new Complex(a, b)', 'double a, double b', 'Complex', undefined, 'Число a + bi.'),
            direct(
              'Complex.Conjugate(z)',
              'Complex z',
              'Complex',
              undefined,
              'Для z = a + bi получим a − bi.',
            ),
          ],
        },
      ],
      [
        'a\\cdot10^{-m},\\ \\texttt{a e-}m',
        'а умножить на десять в степени минус эм',
        'В таблицах расчётов 5,0e-8 означает 5,0·10⁻⁸. Это десятичная запись малого числа.',
        {
          ...implementation('a * Math.Pow(10, -m)', 'double a, int m', 'double', 'a * POWER(10.0, -m)'),
          also: 'научная экспоненциальная запись 1e-4',
          variants: [
            direct('5e-8', '—', 'double', '5e-8', 'Показатель степени в литерале задают цифрами.'),
          ],
        },
      ],
    ],
  },
  {
    title: 'Знаки и элементарные функции',
    sources: ['base'],
    rows: [
      [
        '=,\\ \\ne,\\ \\equiv,\\ \\approx',
        'равно, не равно, тождественно равно, приблизительно равно',
        'Тождество верно на всей оговорённой области. Знак ≈ указывает на приближение, например после округления.',
        {
          ...direct(
            '(a == b, a != b)',
            'double a, double b',
            '(bool, bool)',
            'a = b, a <> b',
            'Сравнение двух значений в одной точке не доказывает тождество.',
          ),
          also: '≅ ≃',
          variants: [
            implementation(
              'Math.Abs(a - b) <= eps',
              'double a, double b, double eps',
              'bool',
              'ABS(a - b) <= eps',
              'Абсолютный допуск eps ≥ 0.',
            ),
          ],
        },
      ],
      [
        '<,\\ >,\\ \\le,\\ \\ge',
        'меньше, больше, не больше, не меньше',
        'Строгие и нестрогие неравенства. В двух последних случаях допускается равенство.',
        {
          ...direct(
            '((a < b), (a > b), a <= b, a >= b)',
            'double a, double b',
            '(bool, bool, bool, bool)',
            'a < b, a > b, a <= b, a >= b',
          ),
          also: '<= >=',
        },
      ],
      [
        '\\ll,\\ \\gg,\\ \\lesssim,\\ \\gtrsim',
        'много меньше, много больше, примерно не больше, примерно не меньше',
        'Сравнения масштабов и ориентировочные границы. Точный допуск задают отдельно.',
        {
          ...analogy(
            '(a <= b / 100, a >= b * 100)',
            'double a, double b',
            '(bool, bool)',
            'a <= b / 100.0, a >= b * 100',
            'Для положительных чисел выбрали разницу в 100 раз. В C# знаки << и >> означают битовый сдвиг.',
          ),
          variants: [
            analogy(
              '(a <= b + eps, a >= b - eps)',
              'double a, double b, double eps',
              '(bool, bool)',
              'a <= b + eps, a >= b - eps',
              'Для ≲ и ≳ здесь выбран абсолютный допуск eps ≥ 0.',
            ),
          ],
        },
      ],
      [
        '\\pm,\\ \\mp',
        'плюс-минус, минус-плюс',
        'В паре выбирают одновременно верхние или одновременно нижние знаки.',
        {
          ...implementation(
            '(a + b, a - b)',
            'double a, double b',
            '(double, double)',
            'a + b, a - b',
            'Оба значения a ± b. Для a ∓ b порядок обратный.',
          ),
          also: '+-',
          variants: [
            implementation(
              '((a + b, c - d), (a - b, c + d))',
              'double a, double b, double c, double d',
              '((double, double), (double, double))',
              'ROW(a + b, c - d), ROW(a - b, c + d)',
              'Для пары a ± b и c ∓ d сначала берём оба верхних знака, затем оба нижних.',
            ),
          ],
        },
      ],
      [
        'a+b,\\ a-b,\\ -a',
        'а плюс бэ, а минус бэ, минус а',
        'Между числами минус означает вычитание, перед числом — переход к противоположному. В формулах с событиями A + B и A − B обозначают объединение и разность событий.',
        {
          ...direct(
            '(a + b, a - b, -a)',
            'double a, double b',
            '(double, double, double)',
            'a + b, a - b, -a',
          ),
          also: 'сложение вычитание',
          variants: [
            direct(
              'A.Union(B)',
              'HashSet<T> A, HashSet<T> B',
              'IEnumerable<T>',
              'TABLE a UNION TABLE b',
              'Сумма событий.',
            ),
            direct(
              'A.Except(B)',
              'HashSet<T> A, HashSet<T> B',
              'IEnumerable<T>',
              'TABLE a EXCEPT TABLE b',
              'Разность событий.',
            ),
          ],
        },
      ],
      [
        'a\\cdot b,\\ ab,\\ \\frac ab',
        'а умножить на бэ, а разделить на бэ',
        'Точка и соседство чисел с буквами могут означать умножение. В дроби b ≠ 0.',
        {
          ...direct('(a * b, a / b)', 'double a, double b', '(double, double)', 'a * b, a / b'),
          also: 'a/b',
        },
      ],
      [
        '|x|',
        'модуль икс',
        'Расстояние от числа до нуля. Для вещественного x равно максимуму из x и −x.',
        { ...direct('Math.Abs(x)', 'double x', 'double', 'ABS(x)'), also: 'абсолютная величина' },
      ],
      [
        '\\sqrt{x},\\ \\sqrt[n]{x}',
        'квадратный корень, корень энной степени',
        'Корень степени n из x — число, которое в степени n даёт x. При чётном n для x ≥ 0 выбирают неотрицательный корень.',
        {
          ...direct('Math.Sqrt(x)', 'double x', 'double', 'SQRT(x)'),
          also: 'радикал',
          variants: [
            direct(
              'double.RootN(x, n)',
              'double x, int n',
              'double',
              undefined,
              'Корень степени n, где n ≥ 1.',
            ),
          ],
        },
      ],
      [
        '\\pi,\\ e',
        'пи, е',
        'Отношение длины окружности к диаметру и основание натурального логарифма.',
        { ...direct('(Math.PI, Math.E)', '—', '(double, double)', 'PI(), EXP(1.0)'), also: 'константа' },
      ],
      [
        'e^x,\\ \\exp(x)',
        'е в степени икс, экспонента',
        'Экспонента — показательная функция с основанием e. Её производная равна ей самой.',
        { ...direct('Math.Exp(x)', 'double x', 'double', 'EXP(x)'), also: 'exp' },
      ],
      [
        '\\ln x,\\ \\lg x,\\ \\log_b x',
        'натуральный, десятичный и по основанию бэ логарифмы',
        'Логарифм x по основанию b — показатель степени, в которую надо возвести b, чтобы получить x. Требуется x > 0, b > 0, b ≠ 1. У ln основание e, у lg — 10.',
        {
          ...direct(
            '(Math.Log(x), Math.Log10(x), Math.Log(x, b))',
            'double x, double b',
            '(double, double, double)',
            'LN(x), LOG(x), LN(x) / LN(b)',
          ),
          also: 'log2 log10',
        },
      ],
      [
        '\\sin x,\\ \\cos x,\\ \\operatorname{tg}x',
        'синус, косинус, тангенс',
        'На единичной окружности синус угла — ордината соответствующей точки, косинус — абсцисса. Тангенс равен их отношению при cos x ≠ 0. Углы даны в радианах.',
        {
          ...direct(
            '(Math.Sin(x), Math.Cos(x), Math.Tan(x))',
            'double x',
            '(double, double, double)',
            'SIN(x), COS(x), TAN(x)',
          ),
          also: 'tan',
        },
      ],
      [
        '\\arccos x',
        'арккосинус икс',
        'Угол от 0 до π, косинус которого равен x. Требуется −1 ≤ x ≤ 1.',
        { ...direct('Math.Acos(x)', 'double x', 'double', 'ACOS(x)'), also: 'acos' },
      ],
      [
        '\\operatorname{sgn}x',
        'знак икс',
        'Результат равен −1, 0 или 1 в зависимости от знака аргумента.',
        { ...direct('Math.Sign(x)', 'double x', 'int', 'SIGN(x)'), also: 'sign signum' },
      ],
      [
        '\\mathrm{const},\\ \\infty',
        'константа, бесконечность',
        'Константа остаётся неизменной. Запись x → ∞ означает неограниченный рост x.',
        {
          ...analogy('const double c = 2.0;', '—', 'double', '2.0 AS c', 'Постоянное значение.'),
          variants: [
            analogy(
              'double.PositiveInfinity',
              '—',
              'double',
              undefined,
              'Специальное значение типа double. Предел при x → ∞ требует отдельного анализа.',
            ),
          ],
        },
      ],
      [
        '\\lfloor x\\rfloor,\\ \\lceil x\\rceil',
        'округление икс вниз и вверх',
        'Округление вниз и вверх до целого. Нижнюю оценку числа шагов округляют вверх.',
        {
          ...direct(
            '(Math.Floor(x), Math.Ceiling(x))',
            'double x',
            '(double, double)',
            'FLOOR(x), CEIL(x)',
            'Значения целые, но их тип остаётся double.',
          ),
          also: 'целая часть',
        },
      ],
    ],
  },
  {
    title: 'Сокращения курса',
    sources: ['base'],
    rows: [
      [
        '\\text{ОДУ}',
        'о-дэ-у',
        'Обыкновенное дифференциальное уравнение связывает производные неизвестной функции одного аргумента с этим аргументом и значениями функции.',
        {
          ...analogy(
            'y + h * f(t, y)',
            { input: 'double t, double y, double h', operation: 'Func<double, double, double> f' },
            'double',
            undefined,
            'Один шаг Эйлера для уравнения y′ = f(t, y).',
          ),
          also: 'ODE',
          sources: ['base', 2, 11, 12, 'exam'],
        },
      ],
      [
        '\\text{УрЧП}',
        'уравнение в частных производных',
        'Неизвестная функция зависит от нескольких аргументов. В уравнение входят её частные производные.',
        {
          ...analogy(
            'u[j] + r * (u[j - 1] - 2 * u[j] + u[j + 1])',
            'double[] u, int j, double r',
            'double',
            undefined,
            'Шаг явной схемы теплопроводности во внутреннем узле. Здесь r = a² Δt / Δx², для устойчивости 0 ≤ r ≤ 1/2.',
          ),
          also: 'УЧП ДУЧП PDE',
          sources: ['base', 2, 11, 'exam'],
        },
      ],
      [
        '\\text{СЛАУ},\\ \\text{СЛУ}',
        'эс-эл-а-у, эс-эл-у',
        'Система линейных алгебраических уравнений — совокупность линейных уравнений, для которых ищут общее решение. Её записывают в матричном виде Ax = b.',
        {
          ...direct(
            'A.Solve(b)',
            'Matrix<double> A, Vector<double> b',
            'Vector<double>',
            undefined,
            'MathNet. Для квадратной невырожденной матрицы A.',
          ),
          also: 'система линейных уравнений',
          sources: ['base', 5, 6, 'exam'],
        },
      ],
      [
        '\\text{МНК}',
        'эм-эн-ка',
        'Метод наименьших квадратов. Подбирает параметры по минимуму суммы квадратов невязок.',
        {
          ...implementation(
            'A.QR().Solve(b)',
            'Matrix<double> A, Vector<double> b',
            'Vector<double>',
            undefined,
            'MathNet. В матрице A строки соответствуют наблюдениям, столбцы линейно независимы.',
          ),
          also: 'least squares',
          sources: ['base', 5, 6, 'exam'],
        },
      ],
      [
        '\\text{ЗЛП},\\ \\text{ЗНП}',
        'зэ-эл-пэ, зэ-эн-пэ',
        'Задача линейного или нелинейного программирования. Для ЗЛП и цель, и ограничения линейны.',
        {
          ...analogy(
            'points.Where(p => p.x + p.y <= 1)',
            'IEnumerable<(double x, double y)> points',
            'IEnumerable<(double x, double y)>',
            'WHERE x + y <= 1',
            'Пример проверки линейного ограничения на заданных точках. Для нелинейного можно взять x² + y² ≤ 1.',
          ),
          also: 'ЛП НЛП',
          sources: ['base', 10, 12, 'exam'],
        },
      ],
      [
        '\\text{ККТ}',
        'ка-ка-тэ',
        'Условия Каруша — Куна — Таккера связывают стационарность функции Лагранжа, допустимость точки, знаки множителей и дополняющую нежёсткость.',
        {
          ...analogy(
            'Math.Abs(lambda * g) <= eps',
            'double lambda, double g, double eps',
            'bool',
            'ABS(lambda * g) <= eps',
            'Одно из условий ККТ для неравенства g ≤ 0. Проверяем дополняющую нежёсткость с допуском eps ≥ 0.',
          ),
          also: 'KKT',
          sources: ['base', 10, 'exam'],
        },
      ],
      [
        '\\text{ГСЧ}',
        'гэ-эс-чэ',
        'Генератор случайных чисел выдаёт последовательность чисел с заданным распределением. В примере с цепью Маркова очередное число задаёт переход.',
        {
          ...direct(
            'Random.Shared.NextDouble()',
            '—',
            'double',
            'RANDOM()',
            'Равномерное псевдослучайное число от 0 включительно до 1 исключительно.',
          ),
          sources: ['base', 3, 12, 'exam'],
        },
      ],
      [
        '\\text{ЭВМ},\\ \\text{ПО}',
        'э-вэ-эм, пэ-о',
        'Электронная вычислительная машина и программное обеспечение.',
        {
          ...analogy(
            '(Environment.MachineName, Environment.Version)',
            '—',
            '(string, Version)',
            undefined,
            'Примеры сведений о системе — имя компьютера и версия среды .NET.',
          ),
          sources: ['base', 'exam'],
        },
      ],
    ],
  },
]
