import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import '@fontsource-variable/inter'
import '../../vendor/ui-kit/src/uiTheme.css'
import '../course/index.css'
import { chapters } from '../chapters'
import { ReadingContext } from '../course/components/Blocks'
import { formulaText } from '../course/components/formulaText'
import { GENERAL_MATERIALS } from '../course/materials'
import { reviewChapters, reviewGroups } from '../course/reviews'
import Roadmap from '../course/pages/Roadmap'
import { CourseMaterials } from '../course/pages/CourseMaterials'
import Notation from '../course/pages/Notation'
import ExamRest from '../course/pages/ExamRest'
import { ReviewMaterials, ReviewSolution, ReviewSheet } from '../course/ReviewPractice'
import { CodeBlock } from '../CodeBlock'
import { sourceTabs } from '../dialogTabs'
import { sourceText, type ModuleName } from '../SourceCode'
import { chapterParts, reviewParts, type Part, type Entry, type IndexPage } from './plan'
import a from '../App.module.css'
import styles from './Book.module.css'

const parts: Part[] = [
  { kind: 'map', title: 'Карта кандидатского минимума' },
  ...GENERAL_MATERIALS.map((doc) => ({ ...doc, kind: 'original' as const })),
  { kind: 'notation', title: 'Словарь нотации' },
  ...chapters.flatMap(({ n, lab }) => chapterParts(n, !!lab)),
  ...reviewChapters.flatMap(reviewParts),
]

function Sources({ file }: { file: ModuleName }) {
  return sourceTabs(file).map(({ filename }) => (
    <CodeBlock
      key={filename}
      lang={filename.endsWith('.json') ? 'JSON' : 'TS'}
      title={filename}
      text={sourceText(file, filename)}
    />
  ))
}

function Content({ part }: { part: Part }) {
  const { kind, title, chapter } = part
  const c = chapter ? chapters[chapter - 1] : undefined
  const review = reviewChapters.find(({ key }) => key === part.review)
  const group = review && (review.section === 4 ? 'Специальная часть' : 'Самостоятельные разборы')
  const heading = c
    ? `Глава ${chapter}   /   ${title}`
    : group
      ? group + '   /   ' + title
      : 'Вычислительная консоль'
  const footer = c
    ? `${chapter}. ${c.short}   /   ${title}`
    : review
      ? review.title + '   /   ' + title
      : title
  return (
    <>
      <style>{`@page course { @bottom-left { content: ${JSON.stringify(footer)} } }`}</style>
      <div className={styles.label}>{heading}</div>
      <h1>{c?.title ?? review?.title ?? title}</h1>
      {kind === 'map' && (
        <article data-reading="">
          <Roadmap />
        </article>
      )}
      {kind === 'notation' && <Notation key={review?.key} chapter={review?.key} />}
      {review && kind === 'theory' && <ExamRest chapter={review} />}
      {review && kind === 'sources' && <ReviewMaterials chapter={review} />}
      {review && kind === 'solution' && <ReviewSolution chapter={review} />}
      {c && (kind === 'theory' || kind === 'solution') && (
        <article data-reading="">
          {kind === 'solution' && c.note && <div className={a.note}>{c.note}</div>}
          <ReadingContext value={{ solution: kind === 'solution', chapter: c.n }}>
            <c.Read solution={kind === 'solution'} />
          </ReadingContext>
        </article>
      )}
      {c?.lab && kind === 'lab' && (
        <div className={styles.lab}>
          <p>Вариант 2 · Расчёты с исходными параметрами</p>
          <c.lab.Page />
        </div>
      )}
      {c?.lab && kind === 'code' && <Sources file={c.lab.file} />}
    </>
  )
}

function Contents({ entries }: { entries: Entry[] }) {
  return (
    <div className={styles.contents}>
      <div className={styles.label}>Вычислительная консоль / Содержание</div>
      <h1>
        Математическое моделирование
        <br />и численные методы
      </h1>
      <h2>Кандидатский минимум</h2>
      <div className={styles.columns}>
        {entries
          .filter((entry) => !entry.chapter && !entry.review)
          .map(({ title, start }) => (
            <div key={title} className={styles.row} data-page={start}>
              <b>{title}</b>
              <strong>{start}</strong>
            </div>
          ))}
      </div>
      <h2>По лекциям</h2>
      {chapters.map(({ n, title }) => {
        const items = entries.filter(({ chapter }) => chapter === n)
        return (
          <div className={styles.row} key={n}>
            <b data-page={items[0].start}>
              {n}. {title}
            </b>
            <div className={styles.numbers}>
              {items.map(({ title, start }) => (
                <span key={title} data-page={start}>
                  {title} <strong>{start}</strong>
                </span>
              ))}
            </div>
          </div>
        )
      })}
      {reviewGroups.map(({ label, chapters }) => (
        <div key={label} className={styles.reviewGroup}>
          <div className={styles.reviewRow}>
            <h2>{label}</h2>
            {reviewParts(chapters[0]).map(({ kind, title }) => (
              <span key={kind}>{kind === 'sheets' ? 'Листы' : title}</span>
            ))}
          </div>
          {chapters.map(({ key, title }) => {
            const items = entries.filter((entry) => entry.review === key)
            return (
              <div key={key} className={styles.row + ' ' + styles.reviewRow}>
                <b data-page={items[0].start}>{title}</b>
                {items.map(({ kind, start }) => (
                  <strong key={kind} data-page={start}>
                    {start}
                  </strong>
                ))}
              </div>
            )
          })}
        </div>
      ))}
      <p>
        Главы и комплекты листов начинаются с лицевой стороны. При двусторонней печати сохраняйте пустые
        обороты.
      </p>
    </div>
  )
}

const root = createRoot(document.getElementById('root')!)
async function show(item: Part | IndexPage, compact = false, side = 0) {
  const sheet = item.kind === 'sheets' && reviewChapters.find((c) => c.key === item.review)
  flushSync(() =>
    root.render(
      sheet ? (
        <ReviewSheet chapter={sheet} index={side} />
      ) : (
        <div data-book="" data-compact={compact || undefined} className={styles.book}>
          {!('entries' in item) ? (
            <Content part={item} />
          ) : item.kind === 'contents' ? (
            <Contents entries={item.entries} />
          ) : (
            <article data-reading="">
              <style>
                {'@page course { @bottom-left { content: "Карта кандидатского минимума" } }'}
              </style>
              <CourseMaterials entries={item.entries} />
            </article>
          )}
        </div>
      ),
    ),
  )
  // Ссылки на маршруты приложения в автономном документе не работают.
  document.querySelectorAll('a[href^="#"]').forEach((a) => a.removeAttribute('href'))
  await document.fonts.ready
  // Графики получают конечную ширину через ResizeObserver.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  for (const el of document.querySelectorAll<HTMLElement>('.katex-display, td > span:has(> .katex)')) {
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 1) {
      el.style.fontSize = (0.98 * el.clientWidth) / el.scrollWidth + 'em'
    }
  }
  if (
    !document.querySelector(
      'article section, main figure, [data-page], [data-review-sheet] section, .' +
        styles.lab +
        ' section',
    ) ||
    document.querySelector('.katex-error')
  ) {
    const section = 'entries' in item ? 'Указатель' : [item.chapter, item.title].join(' ')
    throw new Error('Проверьте содержимое и формулы раздела «' + section + '»')
  }
  if (sheet && (document.body.scrollHeight > 1123 || document.body.scrollWidth > 794)) {
    throw new Error(
      `На листе ${side + 1} главы «${sheet.title}» не хватает места (${document.body.scrollHeight} px)`,
    )
  }
  const links = Array.from(document.querySelectorAll<HTMLElement>('[data-page]'), (el) => {
    const { left, top, right, bottom } = el.getBoundingClientRect()
    return { start: Number(el.dataset.page), left, top, right, bottom }
  })
  const elements = Array.from(document.querySelectorAll<HTMLElement>('.katex'))
  const formulas = elements.map((el) => {
    const color = getComputedStyle(el).color.match(/\d+/g)!.map(Number)
    // У отдельной формулы .katex-html может занимать всю строку.
    const boxes = Array.from(el.querySelectorAll('.katex-base'), (base) => base.getBoundingClientRect())
    const width = Math.max(...boxes.map((b) => b.right)) - Math.min(...boxes.map((b) => b.left))
    return { text: formulaText(el), color, width }
  })
  // В промежуточном PDF цвет связывает фрагменты одной формулы. При сборке
  // возвращаем цвет текста главы, включая линии дробей и знаки корня.
  elements.forEach((el, i) => {
    el.style.color = `rgb(1, ${100 + (i >> 8)}, ${i & 255})`
  })
  return { links, formulas }
}

const book = { parts, titles: chapters.map(({ n, title }) => `${n}. ${title}`), show }
declare global {
  interface Window {
    book: typeof book
  }
}
window.book = book
