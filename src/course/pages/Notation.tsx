import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { SegmentedControl, SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { TableHead, TableColumn, TableBody } from '@reon-iam/ui-kit/DataTable/TableParts'
import { Fragment, useMemo, useState, type ReactNode } from 'react'
import { CodeBlock } from '../../CodeBlock'
import { PrintButton } from '../../PrintButton'
import { prose } from '../../prose'
import { Progressive } from '../../Progressive'
import { notationTabs } from '../../dialogTabs'
import { bookMode } from '../../print/bookMode'
import { Analogy, Example, Section } from '../components/Blocks'
import { M, MB, tex } from '../components/Tex'
import { Symbols } from '../Lesson'
import a from '../../App.module.css'
import styles from './Notation.module.css'
import { chapters, link } from '../../chapters'
import { findNotation, groups, sourceKey } from '../notation/search'
import { kinds, type CodeExample, type Entry, type Group, type Source } from '../notation/types'
import { exampleColumns } from '../notation/display'
import { fitExplanation } from '../notation/fitExplanation'

const allTopics = [{ key: '', label: 'Все разделы' }]
const filters = [
  {
    key: 'chapters',
    label: 'По материалам',
    options: [
      { key: sourceKey('base'), label: 'Общие обозначения' },
      ...chapters.map(({ n, short }) => ({
        key: sourceKey(n),
        label: 'Глава ' + n + ' · ' + short,
        labelClassName: styles.sectionOption,
      })),
      { key: sourceKey('exam'), label: 'К экзамену' },
    ],
  },
  {
    key: 'topics',
    label: 'По темам',
    options: groups.map(({ title }) => ({
      key: title,
      label: title,
      labelClassName: styles.sectionOption,
    })),
  },
]
const filterLabels = new Map(
  [...allTopics, ...filters.flatMap((group) => group.options)].map(({ key, label }) => [key, label]),
)

function References({ sources }: { sources: Source[] }) {
  const links = sources.filter((source) => source !== 'base')
  if (!links.length) return null
  return (
    <span className={styles.references}>
      {links.map((source) =>
        typeof source === 'number' ? (
          <a key={source} href={link(source)} title={chapters[source - 1].title}>
            Глава {source}
          </a>
        ) : (
          <a key={source} href="#/map">
            Карта экзамена
          </a>
        ),
      )}
    </span>
  )
}

function Hint({ example }: { example: CodeExample }) {
  return (
    <div className={styles.hint} ref={example.note && !bookMode ? fitExplanation : undefined}>
      <span className={styles.kind}>{kinds[example.kind]}</span>
      {example.note && <> · {prose(example.note)}</>}
    </div>
  )
}

function Snippet({ cs, sql }: { cs?: string; sql?: string }) {
  return (
    <div className={styles.sample}>
      {cs && (
        <div className={styles.line}>
          <span className={styles.language}>C#</span>
          <code data-lang="cs">
            {cs.split(/(?=\.[A-Za-z])/).map((part, i) => (
              <Fragment key={i}>
                {i > 0 && <wbr />}
                {part}
              </Fragment>
            ))}
          </code>
        </div>
      )}
      {sql && (
        <div className={styles.line}>
          <span className={styles.language}>SQL</span>
          <code data-lang="sql">{sql}</code>
        </div>
      )}
    </div>
  )
}

function Signature({ example }: { example: CodeExample }) {
  const { input, operation, output } = example
  return (
    <dl className={styles.types}>
      <dt>Вход</dt>
      <dd>
        <code>{input}</code>
      </dd>
      {operation && (
        <>
          <dt>Операция</dt>
          <dd>
            <code>{operation}</code>
          </dd>
        </>
      )}
      <dt>Выход</dt>
      <dd>
        <code>{output}</code>
      </dd>
    </dl>
  )
}

export default function Notation({ chapter }: { chapter?: number }) {
  const [query, search] = useState('')
  const [topic, select] = useState('')
  const [tab, setTab] = useState(bookMode ? 'all' : 'base')
  const scope = chapter ?? (tab === 'base' ? 'base' : undefined)
  const choices = useMemo(() => {
    if (scope === undefined) return filters
    const topics = new Set(findNotation('', '', scope).map(({ title }) => title))
    return [{ ...filters[1], options: filters[1].options.filter(({ key }) => topics.has(key)) }]
  }, [scope])
  const filtered = findNotation(query, topic, scope)
  const label = filterLabels.get(topic) ?? 'Все разделы'
  const count = filtered.reduce((sum, g) => sum + g.rows.length, 0)
  const filtering = !!(query.trim() || topic)

  const tools = (
    <div className={styles.searchGroup}>
      {(scope === undefined || choices[0].options.length > 1) && (
        <div className={styles.sectionFilter}>
          <SingleChoiceFilter
            groupLabel="Раздел словаря"
            label={label}
            triggerLabel={'Раздел словаря — ' + label}
            value={topic}
            reserve={36}
            options={allTopics}
            groups={choices}
            onChange={select}
          />
        </div>
      )}
      <div className={styles.search}>
        <SearchField
          label="Поиск по словарю"
          placeholder="Символ, слово, метод или тип"
          shortPlaceholder="Поиск"
          query={query}
          onQuery={search}
          count={count}
          showCount={false}
          fluid
        />
      </div>
      <span className={styles.count} role="status" aria-atomic="true">
        <span className={styles.visuallyHidden}>
          {filtering ? 'Найдено записей ' : 'Всего записей '}
        </span>
        {count}
      </span>
    </div>
  )
  return (
    <>
      {chapter && (
        <div className={styles.chapterTools}>
          {tools}
          <a href="#/notation">Общие обозначения</a>
        </div>
      )}
      {!chapter && !bookMode && (
        <header className={styles.heading}>
          <div className={a.modes}>
            <SegmentedControl
              ariaLabel="Обозначения"
              value={tab}
              options={notationTabs}
              onChange={(key) => {
                setTab(key)
                select('')
              }}
            />
          </div>
          {tools}
          <PrintButton chapter="notation" />
        </header>
      )}
      <Results key={JSON.stringify([scope, topic, query])}>
        {!filtered.length && (
          <p role="status">
            Ничего не найдено.{' '}
            {chapter
              ? 'Проверьте запись или откройте «Словарь нотации».'
              : tab === 'base'
                ? 'Попробуйте поиск во вкладке «Весь словарь».'
                : 'Проверьте запись или выберите «Все разделы».'}
          </p>
        )}
        {filtered.map((group) => (
          <NotationTable key={group.title} group={group} references={!chapter} />
        ))}
        {!chapter && !filtering && (
          <Section id="notation-guide" title="Разбор математической записи">
            <p>
              Значение символа зависит от раздела математики. В теории множеств <M>{tex`P(A)`}</M>{' '}
              обозначает совокупность всех подмножеств <M>{tex`A`}</M>, а в теории вероятностей —
              вероятность события <M>{tex`A`}</M>. Важен и регистр букв. Например, <M>{tex`\Phi`}</M> и{' '}
              <M>{tex`\varphi`}</M> могут обозначать разные функции.
            </p>
            <h3>Как читать примеры</h3>
            <p>
              <b>Прямой аналог</b> — готовая операция. <b>Реализация</b> показывает, как получить
              результат за несколько действий.
              <b> Смысловая аналогия</b> поясняет идею на частном случае. Например, проверка конечного
              набора точек сама по себе не доказывает сходимость.
            </p>
            <p>
              «Вход» показывает данные, «Операция» — передаваемую функцию, «Выход» — тип результата всего
              выражения. Например, в <code>xs.All(p)</code> функция <code>p</code> проверяет каждый
              элемент <code>xs</code>, пока не встретится первый отрицательный результат. В{' '}
              <code>xs.Count(p) == 1</code> метод возвращает <code>int</code>, а сравнение даёт{' '}
              <code>bool</code>. Прочерк на входе означает, что данные не нужны. При <code>void</code>{' '}
              метод выполняет действие без возвращаемого значения.
            </p>
            <p>
              Буквы <code>T</code>, <code>K</code>, <code>X</code> и <code>Y</code> в параметрах
              обобщений обозначают типы. В <code>Func&lt;T, bool&gt;</code> последний тип — результат
              функции. Для фрагментов SQL приняты обозначения PostgreSQL. Сравниваемые значения заданы
              без <code>NULL</code>, а таблицы для операций с множествами имеют одинаковые столбцы.
              Параметры запроса обозначены <code>$1</code> и <code>$2</code>. Многоточие показывает, где
              продолжить запись.
            </p>
            <h3>Пространства имён C# и MathNet</h3>
            <p>
              <b>Math.NET Numerics</b> (в примерах — MathNet) — популярная библиотека с открытым
              исходным кодом для численных вычислений на платформе .NET. Она распространяется бесплатно
              по лицензии MIT. С её помощью можно выполнять операции с матрицами и векторами, решать
              системы уравнений, вычислять интегралы и обрабатывать статистические данные.
            </p>
            <p>
              Для примеров с MathNet установите пакет <code>MathNet.Numerics</code> через NuGet.
              Подключайте только нужные пространства имён с помощью директив <code>using</code>.
              Данные и функции из формул считаются заданными.
            </p>
            <CodeBlock
              lang="C#"
              title="Директивы using"
              text={`using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Threading.Tasks;
using Complex = System.Numerics.Complex;
using BigInteger = System.Numerics.BigInteger;
using MathNet.Numerics;
using MathNet.Numerics.Distributions;
using MathNet.Numerics.Interpolation;
using MathNet.Numerics.LinearAlgebra;
using MathNet.Numerics.LinearAlgebra.Factorization;
using MathNet.Numerics.Statistics;`}
            />
            <h3>Как произносить формулу</h3>
            <p>Разберём определение подмножества из первой лекции.</p>
            <MB>{tex`A \subset B \;\overset{def}{\Longleftrightarrow}\; \forall x\,\bigl(x \in A \Rightarrow x \in B\bigr)`}</MB>
            <ol>
              <li>
                Запись <M>{tex`A \subset B`}</M> означает, что множество <M>{tex`A`}</M> является
                подмножеством <M>{tex`B`}</M>.
              </li>
              <li>
                Знак <M>{tex`\overset{def}{\Longleftrightarrow}`}</M> читается «по определению
                равносильно». Слева записано определяемое понятие, справа — условие, которое раскрывает
                его смысл.
              </li>
              <li>
                <M>{tex`\forall x`}</M> — «для любого объекта x».
              </li>
              <li>
                Формула <M>{tex`(x\in A \Rightarrow x\in B)`}</M> означает, что каждый элемент{' '}
                <M>{tex`A`}</M> принадлежит и множеству <M>{tex`B`}</M>.
              </li>
            </ol>
            <Analogy
              linq={`// A ⊂ B <=> ∀x (x ∈ A => x ∈ B)
bool IsSubset<T>(IEnumerable<T> A, ISet<T> B) =>
    A.All(x => B.Contains(x));      // ∀x∈A: x∈B

// Равносильная проверка состоит в том, что разность множеств A и B пуста.
bool IsSubset2<T>(IEnumerable<T> A, IEnumerable<T> B) =>
    !A.Except(B).Any();`}
              sql={`-- Все строки таблицы A входят в таблицу B.
SELECT NOT EXISTS (
    SELECT x FROM a
    EXCEPT
    SELECT x FROM b
) AS a_is_subset_of_b;`}
            />
            <Example title="Отрицание высказывания с квантором всеобщности">
              <MB>{tex`\neg\bigl(\forall x\ P(x)\bigr) \iff \exists x\ \neg P(x)`}</MB>
              <Symbols
                items={[
                  ['x', 'один из объектов, о которых идёт речь. Здесь это студент из списка группы.'],
                  [
                    'P(x)',
                    'высказывание «студент $x$ сдал экзамен». По ведомости определяем, истинно оно или ложно.',
                  ],
                  [tex`\forall`, '«для каждого». Проверяем, все ли студенты сдали экзамен.'],
                  [
                    tex`\exists`,
                    '«существует». Достаточно найти одного студента, который не сдал экзамен.',
                  ],
                  [
                    tex`\neg`,
                    '«не». Слева отрицаем утверждение обо всей группе, справа — об одном студенте.',
                  ],
                  [tex`\iff`, '«равносильно». Обе части формулы истинны или ложны одновременно.'],
                ]}
              />
              <p>
                Высказывание «Не все студенты сдали экзамен» равносильно утверждению «Хотя бы один
                студент не сдал экзамен». На языке C# это выражается равенством{' '}
                <code>!xs.All(p) == xs.Any(x =&gt; !p(x))</code>. По той же причине для опровержения
                утверждения о том, что функция задаёт норму, достаточно одного примера нарушения любой из
                аксиом нормы.
              </p>
            </Example>
            <h3>Как связаны сокращения</h3>
            <p>
              В ОДУ неизвестная функция зависит от одного аргумента, а в УрЧП — от нескольких. Например,
              в уравнении теплопроводности <M>{'u_t = 2u_{xx}'}</M> температура <M>u</M> зависит от
              координаты <M>x</M> и времени <M>t</M>. Если длину измеряют в метрах, время в секундах, а
              температуру в градусах Цельсия, то <M>u_t</M> измеряют в °C/с, <M>{'u_{xx}'}</M> — в °C/м².
              Коэффициент 2 имеет единицу м²/с, поэтому обе части выражены в °C/с. Разложение по
              пространственным гармоникам даёт ОДУ для их коэффициентов.
            </p>
            <p>
              В неявной разностной схеме для этого уравнения на каждом шаге решают СЛАУ. В линейном МНК
              система уравнений возникает при минимизации суммы квадратов невязок. Все сокращения можно
              найти в поиске.
            </p>
          </Section>
        )}
      </Results>
    </>
  )
}

function Results({ children }: { children: ReactNode }) {
  return (
    <article data-reading="" className={a.reading}>
      <Progressive>{children}</Progressive>
    </article>
  )
}

function NotationTable({ group, references }: { group: Group; references: boolean }) {
  const { code, types } = exampleColumns(group)
  const headings = ['Запись', 'Произносится', 'Смысл']
  if (code) headings.push('.NET · SQL')
  if (types) headings.push('Типы C#')
  return (
    <Section title={group.title} aside={references && <References sources={group.sources} />}>
      <div className={styles.tableWrap}>
        <table className={styles.table} aria-label={group.title} data-columns={headings.length}>
          <TableHead>
            {headings.map((h) => (
              <TableColumn key={h}>{prose(h)}</TableColumn>
            ))}
          </TableHead>
          <TableBody>
            <Progressive first={6} batch={12}>
              {group.rows.map((row) => (
                <NotationEntry key={row[0]} row={row} code={code} types={types} />
              ))}
            </Progressive>
          </TableBody>
        </table>
      </div>
    </Section>
  )
}

// Примеры с общим rowSpan показываем вместе, даже на границе двух порций.
function NotationEntry({ row, code, types }: { row: Entry; code: boolean; types: boolean }) {
  const [symbol, read, meaning, extra] = row
  const examples = extra?.cs ? [extra, ...(extra.variants ?? [])] : [undefined]
  const multiple = examples.length > 1
  return examples.map((example, i) => (
    <tr key={symbol + ':' + i} data-column-offset={i ? 3 : undefined}>
      {i === 0 && (
        <>
          <td rowSpan={examples.length} className={styles.sym}>
            <M>{symbol.replaceAll(',\\ ', ',\\allowbreak\\ ')}</M>
          </td>
          <td rowSpan={examples.length} className={styles.read}>
            «{prose(read)}»
          </td>
          <td rowSpan={examples.length} className={styles.dim}>
            {bookMode ? meaning : <div ref={fitExplanation}>{prose(meaning)}</div>}
            {!multiple && example && <Hint example={example} />}
          </td>
        </>
      )}
      {code && (
        <td className={styles.net}>
          {example || extra?.sql ? (
            <Snippet cs={example?.cs} sql={example ? example.sql : extra?.sql} />
          ) : (
            <span className={styles.empty}>—</span>
          )}
          {multiple && example && <Hint example={example} />}
        </td>
      )}
      {types && (
        <td className={styles.signature}>
          {example && example.output !== '—' ? (
            <Signature example={example} />
          ) : (
            <span className={styles.empty}>—</span>
          )}
        </td>
      )}
    </tr>
  ))
}
