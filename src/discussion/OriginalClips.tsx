import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ZoomIn } from 'lucide-react'
import { Button } from '@reon-iam/ui-kit/Button/Button'
import { Dialog } from '@reon-iam/ui-kit/Dialog/Dialog'
import { originalPage } from '../course/originals'
import { dialogTitles } from '../dialogTabs'
import { bySource, originalClips, type Item } from './catalog'
import wordFiles from './wordFiles.json'
import formulas from './formulas.json'
import s from './OriginalClips.module.css'

type Clip = Item['clips'][number] & { left?: number; right?: number }
type Preview = { src: string; clip: Clip; title: string }
type SourceImage = { src: string; width: number; height: number; marks: Clip['marks'] }
const pageWidth = 1584
const pageHeight = 2240
const percent = (part: number, total: number) => (part / total) * 100 + '%'

// На двух страницах задачника Word накладывает текст поверх формул.
// Показываем сами изображения из DOCX. По нажатию открывается исходная страница.
const embedded: Partial<Record<string, SourceImage>> = {
  'book-49': {
    src: './materials/word/' + formulas['book-49'],
    width: 1404,
    height: 173,
    marks: [[652, 110, 306, 54]],
  },
  'book-69': {
    src: './materials/word/' + formulas['book-69'],
    width: 1394,
    height: 236,
    marks: [
      [553, 142, 205, 43],
      [375, 192, 100, 34],
    ],
  },
}

// Координаты подсветки даны в пикселях исходного снимка.
function Scan({
  src,
  clip,
  full = false,
  formula,
}: {
  src: string
  clip: Clip
  full?: boolean
  formula?: SourceImage
}) {
  const image = formula ?? { src, width: pageWidth, height: pageHeight, marks: clip.marks }
  const crop = !full && !formula
  const left = crop ? (clip.left ?? 72) : 0
  const top = crop ? clip.top : 0
  const width = crop ? (clip.right ?? pageWidth - 72) - left : image.width
  const height = crop ? clip.bottom - top : image.height
  return (
    <span className={formula ? s.embedded : s.scan} style={{ aspectRatio: width + ' / ' + height }}>
      <img
        src={image.src}
        alt=""
        loading={full ? 'eager' : 'lazy'}
        width={image.width}
        height={image.height}
        style={{
          width: percent(image.width, width),
          top: percent(-top, height),
          left: percent(-left, width),
        }}
      />
      {image.marks.map(([x, y, w, h], i) => (
        <span
          key={i}
          className={s.highlight}
          style={{
            left: percent(x - left, width),
            top: percent(y - top, height),
            width: percent(w, width),
            height: percent(h, height),
          }}
        />
      ))}
    </span>
  )
}

function PageView({ src, clip, title }: Preview) {
  const area = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(false)
  useLayoutEffect(() => {
    const box = area.current!
    const [x, y, w, h] = clip.marks[0]
    const center = () => {
      box.scrollTop = ((y + h / 2) / pageHeight) * box.scrollHeight - box.clientHeight / 2
      box.scrollLeft = ((x + w / 2) / pageWidth) * box.scrollWidth - box.clientWidth / 2
    }
    const observer = new ResizeObserver(center)
    observer.observe(box)
    center()
    return () => observer.disconnect()
  }, [clip, zoom])
  return (
    <div className={s.preview}>
      <div className={s.bar}>
        <strong>{title}</strong>
        <Button className={s.zoom} onClick={() => setZoom(!zoom)}>
          {zoom ? 'По ширине' : 'Увеличить'}
        </Button>
      </div>
      <div className={s.scroll} ref={area} tabIndex={0} aria-label={title}>
        <div style={{ minWidth: zoom ? '1300px' : '100%' }}>
          <Scan src={src} clip={clip} full />
        </div>
      </div>
    </div>
  )
}

export function OriginalClips({ item }: { item: Item }) {
  const [selected, select] = useState<Preview | null>(null)
  const { label, material } = bySource.get(item.source)!
  const name = wordFiles[item.source as keyof typeof wordFiles]
  const clips = originalClips(item)
  return (
    <>
      {clips.map((clip, i) => {
        const src = name
          ? './materials/word/' + item.source + '-' + clip.page + '.png'
          : originalPage(material.file, clip.page)
        const key = clip.page + '-' + clip.top
        const canPreview = !('preview' in clip) || clip.preview !== false
        const continuation = clips[i - 1]?.page === clip.page
        const content = (
          <>
            <span className={s.caption}>
              <span>
                <span className={s.printLabel}>{label} · </span>
                {continuation ? 'Ниже на странице' : 'Оригинал · с. ' + clip.page}
              </span>
              {canPreview && (
                <span className={s.zoomLabel}>
                  <ZoomIn size={15} /> Вся страница
                </span>
              )}
            </span>
            <Scan src={src} clip={clip} formula={embedded[item.id]} />
          </>
        )
        if (!canPreview) {
          return (
            <div className={s.clip} key={key}>
              {content}
            </div>
          )
        }
        const title = (name ?? label) + ' · с. ' + clip.page
        return (
          <button
            type="button"
            className={s.clip}
            key={key}
            title={title}
            aria-haspopup="dialog"
            aria-label={'Открыть страницу целиком. ' + label + ', с. ' + clip.page + '. ' + item.place}
            onClick={() => select({ src, title, clip })}
          >
            {content}
          </button>
        )
      })}
      {selected &&
        createPortal(
          <Dialog
            title={dialogTitles.original}
            size={{ width: '1040px', maxHeight: '93dvh' }}
            onClose={() => select(null)}
          >
            <PageView {...selected} />
          </Dialog>,
          document.body,
        )}
    </>
  )
}
