import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { SegmentedControl } from '@reon-iam/ui-kit/controls'
import { ArrowLeft, ArrowRight, CodeXml, Download, ExternalLink, Printer, RotateCcw } from 'lucide-react'
import '@fontsource-variable/inter'
import '../vendor/ui-kit/src/uiTheme.css'
import './course/index.css'
import { ReadingMode } from './course/components/Blocks'
import { TeacherMaterials } from './course/TeacherMaterials'
import { Navigation, references } from './Navigation'
import { sheetPages, pageImage } from './sheets'
import { Code } from './SourceDialog'
import { available, chapters, link, modes, parse, type Chapter, type Mode } from './chapters'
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

function Sheet({ n }: { n: number }) {
  const url = './sheets/' + n + '.pdf'
  const length = sheetPages[n - 1]
  const title = 'Практическая работа № ' + n + ' · А4'
  return (
    <section className={a.sheet}>
      <div className={a.sheetBar}>
        <strong>Чистовой вариант · A4</strong>
        <a href={url} target="_blank" rel="noopener">
          <ExternalLink size={16} />
          Открыть PDF
        </a>
        <a download={'Работа № ' + n + '.pdf'} href={url}>
          <Download size={16} />
          Скачать PDF
        </a>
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
            loading={i ? 'lazy' : 'eager'}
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
  const { n, lab, Read } = c
  const next = chapters[n]
  return (
    <>
      <PageHeading title={c.title}>
        <ChapterTabs chapter={c} mode={mode} />
        <div className={a.actions}>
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
          {mode !== 'pdf' && mode !== 'sources' && (
            <Button aria-label="Печать" title="Печать текущего раздела" onClick={() => window.print()}>
              <Printer />
            </Button>
          )}
        </div>
        {n > 1 && mode !== 'theory' && mode !== 'sources' && (
          <div className={a.meta}>
            Практическая работа № {n} <span>Вариант 2</span>
          </div>
        )}
      </PageHeading>
      {mode === 'sources' ? (
        <TeacherMaterials n={n} />
      ) : mode === 'pdf' ? (
        <Sheet n={n} />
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
      <footer className={a.footer}>
        <a href={n > 1 ? link(n - 1) : '#/map'}>
          <ArrowLeft size={16} />
          {chapters[n - 2]?.short ?? 'Карта кандидатского минимума'}
        </a>
        <a href={next ? link(n + 1) : '#/map'}>
          {next?.short ?? 'Программа экзамена'}
          <ArrowRight size={16} />
        </a>
      </footer>
      {code && lab && <Code file={lab.file} close={() => showCode(false)} />}
    </>
  )
}
function App() {
  const [hash, setHash] = useState(location.hash)
  const { chapter, mode } = parse(hash)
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
        ) : (
          <>
            <PageHeading title={ref.label} />
            <article data-reading="" className={a.reading}>
              {path === '#/notation' ? <Notation /> : <ExamRest />}
            </article>
          </>
        )}
      </main>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
