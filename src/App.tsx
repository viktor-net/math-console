import {
  Activity,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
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
import { Discussion } from './discussion/Discussion'
import { blobUrl } from './course/materials'
import { canonicalHash, chapterRoute, labDetail, link, materialTabs, pageOf } from './routes'
import { LabSection } from './Controls'
import { chapterFiles, type Original } from './course/originals'
import { Navigation, references } from './Navigation'
import { reviewModes, type ReviewChapter } from './course/reviews'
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
import { available, chapters, modes, type Chapter, type Mode } from './chapters'
import Roadmap from './course/pages/Roadmap'
import { SurfaceGallery } from './SurfaceGallery'
import { GraphTarget } from './GraphLinks'
import { graphKey, graphAnchor, graphTopic, initialMethod } from './surface/catalog.ts'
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

function currentRoute() {
  const hash = canonicalHash(location.hash)
  const anchor = graphAnchor(hash)
  let page = anchor ? hash.split('?')[0] : pageOf(hash)
  const route = chapterRoute(page)
  let detail = route?.detail
  const lecture = route?.n ? chapters[route.n - 1] : undefined
  const chapter = lecture ?? route?.review
  const mode = route?.mode ?? 'theory'
  if (
    !chapter &&
    !graphKey(hash) &&
    page !== '#/notation/all' &&
    !page.startsWith('#/discussion/') &&
    !references.some((ref) => ref.href === page)
  ) {
    return { hash: '#/map', page: '#/map', mode: 'theory' as const, anchor: null }
  }
  if (lecture && !available(lecture).includes(mode)) {
    const start = link(lecture.n)
    return { hash: start, page: start, chapter, mode: 'theory' as const, anchor: null }
  }
  let model: string | undefined
  if (anchor && lecture) {
    const scope = mode === 'lab' ? '[data-lab]' : 'article'
    const topic = graphTopic(anchor)
    if (mode === 'lab') {
      detail = labDetail(lecture.n, topic.practice?.[1])
      if (detail) page += '/' + detail
    }
    const section = Number(hash.split('&section=')[1]) || topic.section
    const id = topic.legacy && mode === 'lab' ? topic.group.models[0] : anchor
    const at = mode === 'theory' ? '[data-model-section="' + section + '"]' : ''
    model = scope + ' [data-models~="' + id + '"]' + at
  }
  return { hash, page, chapter, mode, detail, anchor, model }
}

function useRoute() {
  const [route, setRoute] = useState(currentRoute)
  useLayoutEffect(() => {
    const previous = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const navigate = () => setRoute(currentRoute())
    window.addEventListener('hashchange', navigate)
    return () => {
      history.scrollRestoration = previous
      window.removeEventListener('hashchange', navigate)
    }
  }, [])
  useLayoutEffect(() => {
    if (location.hash !== route.hash) history.replaceState(history.state, '', route.hash)
    window.scrollTo(0, 0)
  }, [route])
  return route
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
          <figcaption data-section-title data-sheet={i + 1}>
            {title}
          </figcaption>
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

function ChapterTabs({
  chapter,
  mode,
  details,
}: {
  chapter: CourseChapter
  mode: Mode
  details: Partial<Record<Mode, string>>
}) {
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
          const path = link('n' in chapter ? chapter.n : chapter.key, key)
          location.hash = details[key] ? path + '/' + details[key] : path
        }}
      />
    </nav>
  )
}

function ChapterContent({
  chapter,
  mode,
  material,
  detail,
}: {
  chapter: CourseChapter
  mode: Mode
  material?: Original
  detail: string
}) {
  if (mode === 'notation') return <Notation chapter={'n' in chapter ? chapter.n : chapter.key} />
  if (material)
    return 'n' in chapter ? (
      <TeacherMaterials n={chapter.n} material={material} />
    ) : (
      <ReviewMaterials chapter={chapter} file={material.file} />
    )
  if (mode === 'lab') return null
  if (mode === 'code' && 'n' in chapter && chapter.lab)
    return <SourceCode file={chapter.lab.file} path={link(chapter.n, mode)} detail={detail} />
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

function ChapterPage({
  chapter: c,
  mode,
  detail = '',
}: {
  chapter: CourseChapter
  mode: Mode
  detail?: string
}) {
  // Запускаем расчёт при первом открытии. Activity сохраняет ввод и останавливает эффекты скрытой вкладки.
  const [reset, restart] = useState<number | null>(mode === 'lab' ? 0 : null)
  // При возврате на вкладку открываем тот же документ или расчёт, что и до перехода.
  const [details, remember] = useState<Partial<Record<Mode, string>>>({})
  if ((mode === 'sources' || mode === 'lab') && (details[mode] ?? '') !== detail) {
    remember({ ...details, [mode]: detail })
  }
  const path = link('n' in c ? c.n : c.key, mode)
  if (mode === 'lab' && reset === null) restart(0)
  const lab = 'n' in c ? c.lab : undefined
  const files = mode === 'sources' ? ('n' in c ? chapterFiles(c.n) : reviewFiles) : null

  const documents = materialTabs('n' in c ? c.n : c.key)
  const index = Math.max(0, documents.indexOf(detail))
  const material = files?.[index]
  function select(value: string) {
    const document = documents[Number(value)]
    location.hash = document ? path + '/' + document : path
  }
  const experiment = useMemo(() => lab && <lab.Page />, [lab])
  return (
    <>
      <header className={a.chapterHead}>
        <ChapterTabs chapter={c} mode={mode} details={details} />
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
                  onChange={select}
                />
              </div>
              <SingleChoiceFilter
                groupLabel="Документ"
                triggerLabel={'Документ — ' + files[index].title}
                label={files[index].title}
                value={String(index)}
                options={files.map((f, i) => ({ key: String(i), label: f.title }))}
                onChange={select}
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
                location.hash = path + '/sheets'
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
      <ChapterContent chapter={c} mode={mode} material={material} detail={detail} />
      {'n' in c && lab && reset !== null && (
        <Activity mode={mode === 'lab' ? 'visible' : 'hidden'}>
          <div className={s.page} data-lab="">
            <h2 className={s.labTitle} data-toc-label="Расчёт">
              Расчёт <Variant chapter={c.n} />
            </h2>
            <Progressive key={reset} first={0}>
              <LabSection value={details.lab ?? ''}>{experiment}</LabSection>
            </Progressive>
          </div>
        </Activity>
      )}
    </>
  )
}

export default function App() {
  const route = useRoute()
  const app = useRef<HTMLDivElement>(null)
  const { hash, page, mode, chapter, detail, anchor } = route
  const discussion = page.startsWith('#/discussion/') ? page.slice('#/discussion/'.length) : ''
  const reference = page === '#/notation/all' ? '#/notation' : discussion ? '#/discussion' : page
  const ref = references.find((r) => r.href === reference) ?? references[0]
  const graph = graphKey(hash)
  const path = graph ? '#/graphs' : chapter ? link('n' in chapter ? chapter.n : chapter.key) : ref.href
  const tabTitle = graph
    ? 'Интерактивные модели'
    : chapter
      ? 'n' in chapter
        ? chapter.short
        : chapter.title
      : ref.label
  const printTitle =
    (chapter ? chapter.title + ' · ' + modes[mode] : tabTitle) + ' · Вычислительная консоль'
  useEffect(() => {
    function printAddress() {
      if (app.current) app.current.dataset.printUrl = printUrl(location)
    }
    window.addEventListener('beforeprint', printAddress)
    document.addEventListener('copy', copyFormulas)
    return () => {
      window.removeEventListener('beforeprint', printAddress)
      document.removeEventListener('copy', copyFormulas)
    }
  }, [])
  useEffect(() => {
    document.title = tabTitle
  }, [tabTitle])
  return (
    <div ref={app} className={a.app} data-print-title={printTitle} data-print-url={printUrl(location)}>
      <Navigation path={path} />
      {!graph && <Contents route={route} />}
      <main
        className={path === '#/map' && !graph ? `${a.main} ${a.mapMain}` : a.main}
        onPointerDown={handleDialogPointerDown}
        onPointerOver={highlightColumn}
        onPointerOut={highlightColumn}
      >
        <h1 className={a.pageTitle}>{chapter?.title ?? tabTitle}</h1>
        {graph ? (
          <SurfaceGallery current={graph} method={initialMethod(graph, hash)} />
        ) : chapter ? (
          <GraphTarget value={anchor}>
            <ChapterPage key={path} chapter={chapter} mode={mode} detail={detail} />
          </GraphTarget>
        ) : path === '#/discussion' ? (
          <Discussion key={discussion} focus={discussion} />
        ) : path === '#/map' ? (
          <article data-reading="">
            <Roadmap />
          </article>
        ) : (
          <Notation all={page === '#/notation/all'} />
        )}
      </main>
    </div>
  )
}
