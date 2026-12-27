import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { SegmentedControl, SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { CodeXml, RotateCcw } from 'lucide-react'
import { ChapterTabHelp } from './ChapterTabHelp'
import '@fontsource-variable/inter'
import '../vendor/ui-kit/src/uiTheme.css'
import './course/index.css'
import { ReadingMode } from './course/components/Blocks'
import { copyFormulas } from './course/components/copyFormulas'
import { TeacherMaterials } from './course/TeacherMaterials'
import { blobUrl } from './course/materials'
import { chapterFiles } from './course/originals'
import { Navigation, references } from './Navigation'
import { printUrl } from './printUrl'
import { PdfLabel, PrintButton, PrintTabButton } from './PrintButton'
import { sheetTitles } from './sheets'
import { SheetPage } from './SheetPage'
import { Code } from './SourceDialog'
import { available, link, modes, parse, type Chapter, type Mode } from './chapters'
import Roadmap from './course/pages/Roadmap'
import Notation from './course/pages/Notation'
import ExamRest from './course/pages/ExamRest'
import s from './Layout.module.css'
import a from './App.module.css'

// Меняем подсветку только при переходе между ячейками, в том числе после фильтрации словаря.
function highlightColumn({ target, relatedTarget, pointerType, type }: PointerEvent<HTMLElement>) {
  if (pointerType === 'touch' || !(target instanceof Element)) return
  const cell = target.closest<HTMLTableCellElement>('td, th')
  if (!cell || cell.colSpan !== 1 || (relatedTarget instanceof Node && cell.contains(relatedTarget))) return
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

function scrollToSheets() {
  document.getElementById('sheets')?.scrollIntoView()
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

function Sheet({ n }: { n: number }) {
  const url = './sheets/' + n + '.pdf'
  return (
    <section id="sheets" className={`${a.sheet} ${a.solutionSheets}`} aria-labelledby="sheets-title">
      <div className={a.sheetBar}>
        <h2 id="sheets-title" data-section-title>
          Листы PDF
        </h2>
        <OriginalLink url={url} />
      </div>
      {sheetTitles[n - 1].map((title, i) => (
        <figure className={a.paper} key={i}>
          <figcaption data-section-title>{title}</figcaption>
          <SheetPage work={n} page={i + 1} />
        </figure>
      ))}
    </section>
  )
}

function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className={children ? a.chapterHead : a.head}>
      <h1>{title}</h1>
      {children}
    </header>
  )
}

function ChapterTabs({ chapter, mode }: { chapter: Chapter; mode: Mode }) {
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
        options={available(chapter).map((key) => ({
          key,
          label: modes[key],
          aside: <ChapterTabHelp chapter={chapter} tab={key} />,
        }))}
        onChange={(key) => {
          location.hash = link(chapter.n, key)
        }}
      />
    </nav>
  )
}

function ChapterPage({ chapter: c, mode }: { chapter: Chapter; mode: Mode }) {
  const [code, showCode] = useState(false)
  const [reset, restart] = useState(0)
  const [index, select] = useState(0)
  const { n, lab, Read } = c
  const files = mode === 'sources' ? chapterFiles(n) : null
  const material = files?.[index]
  return (
    <>
      <PageHeading title={c.title}>
        <div className={a.chapterNav}>
          <ChapterTabs chapter={c} mode={mode} />
          <div className={a.chapterTools}>
            {files && files.length > 1 && (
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
            )}
            {n > 1 && (mode === 'solution' || mode === 'lab') && (
              <span className={a.variant}>Вариант 2</span>
            )}
          </div>
        </div>
        <div className={a.actions} role="group" aria-label="Действия главы">
          <div className={a.codeSlot}>
            {lab && (
              <Button
                variant="toolbar"
                className={a.action}
                onClick={() => showCode(true)}
                aria-label="Исходный код"
                title="Исходный код"
              >
                <CodeXml />
                <span>Код</span>
              </Button>
            )}
          </div>
          {material && <OriginalLink url={blobUrl(material.file)} />}
          {mode === 'solution' && (
            <Button
              variant="toolbar"
              className={a.extraAction}
              onClick={scrollToSheets}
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
              onClick={() => restart(reset + 1)}
            >
              <RotateCcw />
              <span>Сброс</span>
            </Button>
          )}
          {mode !== 'sources' && <PrintTabButton mode={mode} />}
          <PrintButton chapter={n} />
        </div>
      </PageHeading>
      {material ? (
        <TeacherMaterials n={n} material={material} />
      ) : mode === 'lab' && lab ? (
        <div className={s.page}>
          <lab.Page key={reset} />
        </div>
      ) : (
        <article data-reading="" className={a.reading} key={mode}>
          {mode === 'solution' && c.note && <div className={a.note}>{c.note}</div>}
          <ReadingMode.Provider value={mode === 'solution' ? 'solution' : 'theory'}>
            <Read solution={mode === 'solution'} />
          </ReadingMode.Provider>
        </article>
      )}
      {mode === 'solution' && <Sheet n={n} />}
      {code && lab && <Code file={lab.file} close={() => showCode(false)} />}
    </>
  )
}
function App() {
  const [hash, setHash] = useState(location.hash)
  const { chapter, mode, showSheets } = parse(hash)
  const review = /^#\/exam\/([a-z-]+)$/.exec(hash)?.[1]
  const ref = references.find((r) => r.href === (review ? '#/exam' : hash)) ?? references[0]
  const path = chapter ? link(chapter.n) : ref.href
  const title = (chapter ? chapter.title + ' · ' + modes[mode] : ref.label) + ' · Вычислительная консоль'
  useEffect(() => {
    function navigate() {
      setHash(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.addEventListener('copy', copyFormulas)
    return () => document.removeEventListener('copy', copyFormulas)
  }, [])
  useEffect(() => {
    if (showSheets) scrollToSheets()
  }, [chapter, showSheets])
  useEffect(() => {
    if (review) document.getElementById(review)?.scrollIntoView()
  }, [review])
  useEffect(() => {
    document.title = title
  }, [title])
  return (
    <div className={a.app} data-print-title={title} data-print-url={printUrl(location)}>
      <Navigation path={path} mode={mode} />
      <main
        className={path === '#/map' ? `${a.main} ${a.mapMain}` : a.main}
        onPointerOver={highlightColumn}
        onPointerOut={highlightColumn}
      >
        {chapter ? (
          <ChapterPage key={chapter.n} chapter={chapter} mode={mode} />
        ) : path === '#/map' ? (
          <article data-reading="">
            <Roadmap />
          </article>
        ) : path === '#/notation' ? (
          <Notation title={ref.label} />
        ) : (
          <>
            <PageHeading title={ref.label} />
            <article data-reading="" className={a.reading}>
              <ExamRest />
            </article>
          </>
        )}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
