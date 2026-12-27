import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { SegmentedControl, SingleChoiceFilter } from '@reon-iam/ui-kit/controls'
import { Tabs } from './Controls'
import { CodeXml, Download, ExternalLink, FileText, Printer, RotateCcw } from 'lucide-react'
import '@fontsource-variable/inter'
import '../vendor/ui-kit/src/uiTheme.css'
import './course/index.css'
import { ReadingMode } from './course/components/Blocks'
import { copyFormulas } from './course/components/copyFormulas'
import { TeacherMaterials } from './course/TeacherMaterials'
import { blobUrl } from './course/materials'
import { chapterFiles } from './course/originals'
import { Navigation, references } from './Navigation'
import { sheetPages, pageImage } from './sheets'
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
  let column = 0
  for (const item of (cell.parentElement as HTMLTableRowElement).cells) {
    if (item === cell) break
    column += item.colSpan
  }
  for (const row of table.rows) {
    let index = 0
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

function PdfLinks({ url, file }: { url: string; file: string }) {
  return (
    <div className={a.documentLinks}>
      <a href={url} target="_blank" rel="noopener" aria-label="Открыть PDF" title="Открыть PDF">
        <ExternalLink size={16} />
        <span>Открыть PDF</span>
      </a>
      <a href={url} download={file} aria-label="Скачать PDF" title="Скачать PDF">
        <Download size={16} />
        <span>Скачать PDF</span>
      </a>
    </div>
  )
}

function Sheet({ n }: { n: number }) {
  const url = './sheets/' + n + '.pdf'
  const length = sheetPages[n - 1]
  const title = 'Листы решения № ' + n + ' · А4'
  return (
    <section id="sheets" className={`${a.sheet} ${a.solutionSheets}`} aria-labelledby="sheets-title">
      <div className={a.sheetBar}>
        <h2 id="sheets-title" data-section-title>
          Листы PDF
        </h2>
        <PdfLinks url={url} file={'Работа № ' + n + '.pdf'} />
      </div>
      {Array.from({ length }, (_, i) => (
        <figure className={a.paper} key={i}>
          <figcaption data-section-title>
            Страница {i + 1} из {length}
          </figcaption>
          <img
            src={pageImage(n, i + 1)}
            alt={title + ', страница ' + (i + 1)}
            width="1584"
            height="2240"
            loading="lazy"
          />
        </figure>
      ))}
    </section>
  )
}

function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className={a.head}>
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
    <nav ref={nav} className={chapter.lab ? a.labModes : a.modes} aria-label="Материалы главы">
      <SegmentedControl
        ariaLabel="Материалы главы"
        value={mode}
        options={available(chapter).map((key) => ({ key, label: modes[key] }))}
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
        <div className={a.chapterModes}>
          <ChapterTabs chapter={c} mode={mode} />
          {files && files.length > 1 && (
            <div className={a.documents}>
              <Tabs label="Документ" labels={files.map((f) => f.title)} index={index} set={select} />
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
        <div className={a.actions}>
          {material && <PdfLinks url={blobUrl(material.file)} file={material.file} />}
          {mode === 'solution' && (
            <Button onClick={scrollToSheets} aria-label="Листы PDF" title="Перейти к листам PDF">
              <FileText />
              <span>Листы PDF</span>
            </Button>
          )}
          {lab && (
            <Button onClick={() => showCode(true)} aria-label="Исходный код" title="Исходный код">
              <CodeXml />
              <span>Код</span>
            </Button>
          )}
          {mode === 'lab' && (
            <Button
              aria-label="Сбросить параметры"
              title="Сбросить параметры"
              onClick={() => restart(reset + 1)}
            >
              <RotateCcw />
            </Button>
          )}
          {mode !== 'sources' && (
            <Button aria-label="Печать" title="Печать текущего раздела" onClick={() => window.print()}>
              <Printer />
            </Button>
          )}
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
    document.title =
      (chapter ? chapter.title + ' · ' + modes[mode] : ref.label) + ' · Вычислительная консоль'
  }, [chapter, mode, ref])
  return (
    <div className={a.app}>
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
