import {
  Activity,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type PointerEvent,
} from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { SegmentedControl, SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { RotateCcw } from 'lucide-react'
import { ChapterTabHelp } from './ChapterTabHelp'
import { handleDialogPointerDown } from './dialogDrag'
import '@fontsource-variable/inter'
import '../vendor/ui-kit/src/uiTheme.css'
import './course/index.css'
import { ReadingContext, Variant } from './course/components/Blocks'
import { copyFormulas } from './course/components/copyFormulas'
import { TeacherMaterials } from './course/TeacherMaterials'
import { blobUrl } from './course/materials'
import { chapterFiles, type Original } from './course/originals'
import { Navigation, references } from './Navigation'
import { reviewLink, reviewRoute, reviewModes, type ReviewChapter } from './course/reviews'
import { reviewFiles } from './course/reviewSources'
import { reviewSheets } from './course/reviewTasks'
import { ReviewMaterials, ReviewSolution, ReviewSheet } from './course/ReviewPractice'
import { Contents } from './Contents'
import { Progressive } from './Progressive'
import { prose } from './prose'
import { printUrl } from './printUrl'
import { PdfLabel, PrintButton, PrintTabButton } from './PrintButton'
import { sheetTitles } from './sheets'
import { SheetPage } from './SheetPage'
import { SourceCode } from './SourceCode'
import { available, link, modes, parse, type Chapter, type Mode } from './chapters'
import Roadmap from './course/pages/Roadmap'
import { SurfaceGallery } from './SurfaceGallery'
import { GraphTarget } from './GraphLinks'
import { graphKey, graphAnchor } from './surface/catalog.ts'
import Notation from './course/pages/Notation'
import ExamRest from './course/pages/ExamRest'
import s from './Layout.module.css'
import a from './App.module.css'

// Меняем подсветку только при переходе между ячейками, в том числе после фильтрации словаря.
function highlightColumn({ target, relatedTarget, pointerType, type }: PointerEvent<HTMLElement>) {
  if (pointerType === 'touch' || !(target instanceof Element)) return
  const cell = target.closest<HTMLTableCellElement>('td, th')
  if (!cell || cell.colSpan !== 1 || (relatedTarget instanceof Node && cell.contains(relatedTarget)))
    return
  const table = cell.closest('table')
  if (!table) return

  // В строке итогов перед числом может быть объединённая подпись.
  // Варианты одной формулы делят первые ячейки через rowSpan.
  let column = Number(cell.parentElement?.dataset.columnOffset ?? 0)
  for (const item of (cell.parentElement as HTMLTableRowElement).cells) {
    if (item === cell) break
    column += item.colSpan
  }
  for (const row of table.rows) {
    let index = Number(row.dataset.columnOffset ?? 0)
    for (const item of row.cells) {
      if (index === column && item.colSpan === 1) {
        item.toggleAttribute('data-hover-column', type === 'pointerover')
      }
      index += item.colSpan
      if (index > column) break
    }
  }
}

function subscribeToRoute(notify: () => void) {
  window.addEventListener('hashchange', notify)
  return () => window.removeEventListener('hashchange', notify)
}

function currentRoute() {
  return location.hash
}

// Ссылка может указывать на ещё не показанный фрагмент. Ждём его появления
// только в пределах текущей страницы, чтобы не прокрутить следующую.
function scrollToTarget(selector: string) {
  const main = document.querySelector('main')!
  const route = location.hash
  const observer = new MutationObserver(find)
  let active = true
  function find() {
    const target = main.querySelector(selector)
    if (!target) return
    observer.disconnect()
    document.fonts.ready.then(() => {
      if (active && location.hash === route && target.isConnected)
        target.scrollIntoView({ block: 'start' })
    })
  }
  observer.observe(main, { childList: true, subtree: true, attributeFilter: ['data-surface'] })
  find()
  return () => {
    active = false
    observer.disconnect()
  }
}

function OriginalLink({ url }: { url: string }) {
  return (
    <Button
      variant="toolbar"
      className={a.action}
      href={url}
      target="_blank"
      rel="noopener"
      title="Открыть исходный PDF в новой вкладке"
    >
      <PdfLabel>Посмотреть оригинал</PdfLabel>
    </Button>
  )
}

type CourseChapter = Chapter | ReviewChapter

function Sheet({ chapter }: { chapter: CourseChapter }) {
  const url =
    'n' in chapter ? './sheets/' + chapter.n + '.pdf' : './print/sheets-' + chapter.key + '.pdf'
  const titles =
    'n' in chapter
      ? sheetTitles[chapter.n - 1]
      : reviewSheets(chapter).map((_, i) => chapter.title + ' · Лист ' + (i + 1))
  return (
    <section id="sheets" className={`${a.sheet} ${a.solutionSheets}`} aria-labelledby="sheets-title">
      <div className={a.sheetBar}>
        <h2 id="sheets-title" data-section-title>
          Листы PDF
        </h2>
        <OriginalLink url={url} />
      </div>
      {titles.map((title, i) => (
        <figure className={a.paper} key={i}>
          <figcaption data-section-title>{title}</figcaption>
          {'n' in chapter ? (
            <SheetPage work={chapter.n} page={i + 1} />
          ) : (
            <ReviewSheet chapter={chapter} index={i} />
          )}
        </figure>
      ))}
    </section>
  )
}

function ChapterTabs({ chapter, mode }: { chapter: CourseChapter; mode: Mode }) {
  const tabs = 'n' in chapter ? available(chapter) : reviewModes
  const nav = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = nav.current
    if (el && el.scrollWidth > el.clientWidth) {
      el.querySelector('input:checked')?.closest('label')?.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
      })
    }
  }, [mode])
  return (
    <nav ref={nav} className={a.modes} aria-label="Материалы главы">
      <SegmentedControl
        ariaLabel="Материалы главы"
        value={mode}
        options={tabs.map((key) => ({
          key,
          label: modes[key],
          aside: <ChapterTabHelp chapter={chapter} tab={key} />,
        }))}
        onChange={(key) => {
          if ('n' in chapter) location.hash = link(chapter.n, key)
          else if (key !== 'lab' && key !== 'code') location.hash = reviewLink(chapter.key, key)
        }}
      />
    </nav>
  )
}

function ChapterContent({
  chapter,
  mode,
  material,
}: {
  chapter: CourseChapter
  mode: Mode
  material?: Original
}) {
  if (mode === 'notation') return <Notation chapter={'n' in chapter ? chapter.n : chapter.key} />
  if (material)
    return 'n' in chapter ? (
      <TeacherMaterials n={chapter.n} material={material} />
    ) : (
      <ReviewMaterials chapter={chapter} file={material.file} />
    )
  if (mode === 'lab') return null
  if (mode === 'code' && 'n' in chapter && chapter.lab) return <SourceCode file={chapter.lab.file} />
  const solution = mode === 'solution'
  if ('key' in chapter && !solution) return <ExamRest chapter={chapter} />
  return (
    <Progressive key={mode}>
      {'key' in chapter ? (
        <ReviewSolution chapter={chapter} />
      ) : (
        <article data-reading="" className={a.reading}>
          {solution && chapter.note && <div className={a.note}>{prose(chapter.note)}</div>}
          <ReadingContext value={{ solution, chapter: chapter.n }}>
            <chapter.Read solution={solution} />
          </ReadingContext>
        </article>
      )}
      {solution && <Sheet chapter={chapter} />}
    </Progressive>
  )
}

function ChapterPage({ chapter: c, mode }: { chapter: CourseChapter; mode: Mode }) {
  // Запускаем расчёт при первом открытии. Activity сохраняет ввод и останавливает эффекты скрытой вкладки.
  const [reset, restart] = useState<number | null>(mode === 'lab' ? 0 : null)
  const [index, select] = useState(0)
  const sheetJump = useRef<() => void>(undefined)
  useEffect(() => () => sheetJump.current?.(), [mode])
  if (mode === 'lab' && reset === null) restart(0)
  const lab = 'n' in c ? c.lab : undefined
  const files = mode === 'sources' ? ('n' in c ? chapterFiles(c.n) : reviewFiles) : null
  const material = files?.[index]
  const experiment = useMemo(() => lab && <lab.Page />, [lab])
  return (
    <>
      <header className={a.chapterHead}>
        <ChapterTabs chapter={c} mode={mode} />
        {files && files.length > 1 && (
          <div className={a.chapterTools}>
            <div className={a.documents}>
              <div className={a.modes}>
                <SegmentedControl
                  ariaLabel="Документ"
                  value={String(index)}
                  options={files.map((file, i) => ({
                    key: String(i),
                    label: file.title,
                    aside: <ChapterTabHelp chapter={c} tab={file} />,
                  }))}
                  onChange={(value) => select(Number(value))}
                />
              </div>
              <SingleChoiceFilter
                groupLabel="Документ"
                triggerLabel={'Документ — ' + files[index].title}
                label={files[index].title}
                value={String(index)}
                options={files.map((f, i) => ({ key: String(i), label: f.title }))}
                onChange={(value) => select(Number(value))}
              />
            </div>
          </div>
        )}
        <div className={a.actions} role="group" aria-label="Действия главы">
          {material && <OriginalLink url={blobUrl(material.file)} />}
          {mode === 'solution' && (
            <Button
              variant="toolbar"
              className={a.extraAction}
              onClick={() => {
                sheetJump.current?.()
                sheetJump.current = scrollToTarget('#sheets')
              }}
              aria-label="Листы PDF"
              title="Перейти к листам PDF"
            >
              <PdfLabel>Листы</PdfLabel>
            </Button>
          )}
          {mode === 'lab' && (
            <Button
              variant="toolbar"
              className={a.extraAction}
              aria-label="Сбросить параметры"
              title="Сбросить параметры"
              onClick={() => restart((key) => (key ?? 0) + 1)}
            >
              <RotateCcw />
              <span>Сброс</span>
            </Button>
          )}
          {mode !== 'sources' && <PrintTabButton mode={mode} />}
          <PrintButton chapter={'n' in c ? c.n : c} />
        </div>
      </header>
      <ChapterContent chapter={c} mode={mode} material={material} />
      {'n' in c && lab && reset !== null && (
        <Activity mode={mode === 'lab' ? 'visible' : 'hidden'}>
          <div className={s.page} data-lab="">
            <h2 className={s.labTitle} data-toc-label="Расчёт">
              Расчёт <Variant chapter={c.n} />
            </h2>
            <Progressive key={reset} first={0}>
              {experiment}
            </Progressive>
          </div>
        </Activity>
      )}
    </>
  )
}

export default function App() {
  const hash = useSyncExternalStore(subscribeToRoute, currentRoute)
  const anchor = graphAnchor(hash)
  const lecture = parse(anchor ? hash.split('?')[0] : hash)
  const { chapter } = lecture
  const review = reviewRoute(hash)
  const mode = review?.mode ?? lecture.mode
  const showSheets = review?.showSheets ?? lecture.showSheets
  const ref = references.find((r) => r.href === hash) ?? references[0]
  const path = chapter ? link(chapter.n) : review ? reviewLink(review.chapter.key) : ref.href
  const graph = graphKey(hash)
  const tabTitle = graph ? '3D-графики' : (chapter?.short ?? review?.chapter.title ?? ref.label)
  const printTitle =
    (chapter || review ? (chapter?.title ?? tabTitle) + ' · ' + modes[mode] : tabTitle) +
    ' · Вычислительная консоль'
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [hash])
  useEffect(() => {
    document.addEventListener('copy', copyFormulas)
    return () => document.removeEventListener('copy', copyFormulas)
  }, [])
  useEffect(() => {
    if (showSheets) return scrollToTarget('#sheets')
    if (anchor && chapter) {
      const scope = mode === 'lab' ? '[data-lab]' : 'article'
      return scrollToTarget(`${scope} [data-surface="${anchor}"]`)
    }
    if (review?.anchor) return scrollToTarget(`[id="${review.anchor}"]`)
  }, [hash, showSheets, chapter, mode, anchor, review?.anchor])
  useEffect(() => {
    document.title = tabTitle
  }, [tabTitle])
  return (
    <div className={a.app} data-print-title={printTitle} data-print-url={printUrl(location)}>
      <Navigation path={path} />
      {/* Старые закладки на темы экзамена используют общий путь обзора. */}
      {!graph && (
        <Contents
          key={review?.chapter.key}
          path={review && mode === 'theory' ? '#/exam' : path}
          mode={mode}
        />
      )}
      <main
        className={path === '#/map' && !graph ? `${a.main} ${a.mapMain}` : a.main}
        onPointerDown={handleDialogPointerDown}
        onPointerOver={highlightColumn}
        onPointerOut={highlightColumn}
      >
        <h1 className={a.pageTitle}>{chapter?.title ?? tabTitle}</h1>
        {graph ? (
          <SurfaceGallery current={graph} />
        ) : chapter ? (
          <GraphTarget value={anchor}>
            <ChapterPage key={chapter.n} chapter={chapter} mode={mode} />
          </GraphTarget>
        ) : review ? (
          <ChapterPage key={review.chapter.key} chapter={review.chapter} mode={mode} />
        ) : path === '#/map' ? (
          <article data-reading="">
            <Roadmap />
          </article>
        ) : (
          <Notation />
        )}
      </main>
    </div>
  )
}
