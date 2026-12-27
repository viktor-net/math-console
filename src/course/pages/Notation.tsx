import { SearchField } from '@reon-iam/ui-kit/SearchField'
import { SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { TableHead, TableColumn, TableBody } from '@reon-iam/ui-kit/DataTable/TableParts'
import { useEffect, useRef, useState } from 'react'
import { Analogy, Example, Section } from '../components/Blocks'
import { M, MB, tex } from '../components/Tex'
import a from '../../App.module.css'
import styles from './Notation.module.css'
import { chapters, link } from '../../chapters'
import { findNotation, groups, sourceKey } from '../notation/search'
import type { Group, Source } from '../notation/types'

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
          <a key={source} href="#/exam">
            Обзор
          </a>
        ),
      )}
    </span>
  )
}

/**
 * Бейдж кода в колонке «.NET · SQL».
 *
 * Запись должна занимать одну строку. Если она не влезает в ширину ячейки,
 * уменьшаем кегль — плавно, пропорционально превышению, но не ниже предела
 * (иначе код станет нечитаемым). Перенос строки остаётся крайней мерой.
 */
function CodeFit({ lang, children }: { lang: 'cs' | 'sql'; children: string }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      // Сбрасываем кегль к исходному и меряем заново.
      el.style.fontSize = ''
      const avail = el.parentElement ? el.parentElement.clientWidth : 0
      if (!avail) return
      // Ширина «как есть»: scrollWidth не переносит текст при nowrap-замере.
      const prevWhite = el.style.whiteSpace
      el.style.whiteSpace = 'nowrap'
      const need = el.scrollWidth
      el.style.whiteSpace = prevWhite
      if (need <= avail) return
      const base = parseFloat(getComputedStyle(el).fontSize) || 12.8
      const min = 9
      const next = Math.max(min, Math.floor(base * (avail / need) * 10) / 10)
      el.style.fontSize = next + 'px'
    }
    fit()
    const ro = new ResizeObserver(fit)
    if (ref.current?.parentElement) ro.observe(ref.current.parentElement)
    window.addEventListener('resize', fit)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', fit)
    }
  }, [children])

  return (
    <code ref={ref} className={lang === 'cs' ? styles.cs : styles.sql} data-lang={lang}>
      {children}
    </code>
  )
}

export default function Notation({ title }: { title: string }) {
  const [query, search] = useState('')
  const [topic, select] = useState('')
  const filtered = findNotation(query, topic)
  const label = filterLabels.get(topic) ?? 'Все разделы'
  const count = filtered.reduce((sum, g) => sum + g.rows.length, 0)
  const filtering = !!(query.trim() || topic)

  return (
    <>
      <header className={`${a.head} ${styles.heading}`}>
        <h1>{title}</h1>
        <div className={styles.searchGroup}>
          <div className={styles.search}>
            <SearchField
              label="Поиск по словарю"
              placeholder="Символ, название или смысл"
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
        <div className={styles.sectionFilter}>
          <SingleChoiceFilter
            groupLabel="Раздел словаря"
            label={label}
            triggerLabel={'Раздел словаря — ' + label}
            value={topic}
            reserve={36}
            options={allTopics}
            groups={filters}
            onChange={select}
          />
        </div>
      </header>
      <NotationEntries filtered={filtered} filtering={filtering} />
    </>
  )
}

function NotationEntries({ filtered, filtering }: { filtered: typeof groups; filtering: boolean }) {
  return (
    <article data-reading="" className={a.reading}>
      {!filtered.length && (
        <p role="status">Ничего не найдено. Проверьте запись или выберите «Все разделы».</p>
      )}
      {!filtering && (
        <p>
          Выберите главу или тему в меню «Все разделы». Для поиска критерия Пирсона введите{' '}
          <M>{tex`\chi^2`}</M>, «хи-квадрат» или <code>chi2</code>.{' '}
          <button
            type="button"
            className={styles.guideLink}
            onClick={() => document.getElementById('notation-guide')?.scrollIntoView()}
          >
            Перейти к разбору формулы
          </button>
        </p>
      )}
      {filtered.map((group) => (
        <NotationTable key={group.title} group={group} />
      ))}
      {!filtering && (
        <Section id="notation-guide" title="Разбор математической записи">
          <p>
            Сначала посмотрите на раздел. В теории множеств <M>P(A)</M> означает множество всех
            подмножеств A, а в теории вероятностей — вероятность события A. В формулах регистр важен,
            например <M>{tex`\Phi`}</M> и <M>{tex`\varphi`}</M> читаются похоже, но используются
            по-разному.
          </p>
          <p>
            В кавычках дана подсказка для чтения. В последнем столбце показаны примеры для C# и SQL.
            Выражения с многоточием обозначают схему записи. Агрегаты для набора наблюдений вычисляют
            выборочные характеристики.
          </p>
          <h3>Как произносить формулу</h3>
          <p>Разберём определение подмножества из первой лекции.</p>
          <MB>{tex`A \subset B \;\overset{def}{\Longleftrightarrow}\; \forall x\,\bigl(x \in A \Rightarrow x \in B\bigr)`}</MB>
          <ol>
            <li>
              <M>{tex`A \subset B`}</M> — «A является подмножеством B». Это то, что мы определяем.
            </li>
            <li>
              <M>{tex`\overset{def}{\Longleftrightarrow}`}</M> — «по определению равносильно». Слева
              новое понятие, справа его смысл.
            </li>
            <li>
              <M>{tex`\forall x`}</M> — «для любого объекта x».
            </li>
            <li>
              <M>{tex`(x\in A \Rightarrow x\in B)`}</M> — «если x лежит в A, то x лежит и в B».
            </li>
          </ol>
          <Analogy
            csharp={`// A ⊂ B <=> ∀x (x ∈ A => x ∈ B)
bool IsSubset<T>(IEnumerable<T> A, ISet<T> B) =>
    A.All(x => B.Contains(x));      // ∀x∈A: x∈B

// или: «нет элементов A вне B»
bool IsSubset2<T>(IEnumerable<T> A, IEnumerable<T> B) =>
    !A.Except(B).Any();`}
            sql={`-- A ⊂ B <=> в A нет строк, которых нет в B
SELECT NOT EXISTS (
    SELECT x FROM a
    EXCEPT
    SELECT x FROM b
) AS a_is_subset_of_b;`}
          />
          <Example title="∀ и ∃ меняются местами при отрицании">
            <MB>{tex`\neg\bigl(\forall x\ P(x)\bigr) \iff \exists x\ \neg P(x)`}</MB>
            <p>
              «Не все студенты сдали» = «существует студент, который не сдал». В C# это можно записать
              как <code>!xs.All(p) == xs.Any(x =&gt; !p(x))</code>. Чтобы опровергнуть утверждение «это
              норма», достаточно привести контрпример, в котором нарушена хотя бы одна аксиома.
            </p>
          </Example>
          <h3>Как связаны сокращения</h3>
          <p>
            В ОДУ неизвестная функция зависит от одного аргумента, а в УрЧП — от нескольких. Например, в
            уравнении теплопроводности <M>{'u_t = 2u_{xx}'}</M> температура зависит от координаты и
            времени. Разложение по пространственным гармоникам даёт ОДУ для их коэффициентов.
          </p>
          <p>
            В неявной разностной схеме для этого уравнения на каждом шаге решают СЛАУ. В линейном МНК
            система уравнений возникает при минимизации суммы квадратов невязок. Все сокращения можно
            найти в поиске.
          </p>
        </Section>
      )}
    </article>
  )
}

function NotationTable({ group }: { group: Group }) {
  const withCode = group.rows.some(([, , , extra]) => extra?.cs || extra?.sql)
  const headings = ['Запись', 'Произносится', 'Смысл']
  if (withCode) headings.push('.NET · SQL')
  return (
    <Section title={group.title} aside={<References sources={group.sources} />}>
      <div className={styles.tableWrap}>
        <table className={styles.table} aria-label={group.title}>
          <TableHead>
            {headings.map((h) => (
              <TableColumn key={h}>{h}</TableColumn>
            ))}
          </TableHead>
          <TableBody>
            {group.rows.map(([symbol, read, meaning, { cs, sql } = {}]) => (
              <tr key={symbol}>
                <td className={styles.sym}>
                  <M>{symbol}</M>
                </td>
                <td className={styles.read}>«{read}»</td>
                <td className={styles.dim}>{meaning}</td>
                {withCode && (
                  <td className={styles.net}>
                    <div className={styles.netList}>
                      {!cs && !sql && <span aria-label="Без примера кода">—</span>}
                      {cs && <CodeFit lang="cs">{cs}</CodeFit>}
                      {sql && <CodeFit lang="sql">{sql}</CodeFit>}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </TableBody>
        </table>
      </div>
    </Section>
  )
}
