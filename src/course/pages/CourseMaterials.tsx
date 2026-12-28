import { chapters, type Chapter } from '../../chapters'
import { PdfLabel } from '../../PrintButton'
import type { Entry } from '../../print/plan'
import { Card, Section } from '../components/Blocks'
import { mapSections } from '../mapSections'
import { blobUrl, GENERAL_MATERIALS, type Material } from '../materials'
import { chapterFiles } from '../originals'
import s from './CourseMaterials.module.css'

const general = [
  ...GENERAL_MATERIALS,
  { file: chapterFiles(1)[2].file, title: 'Задачник по функциональному анализу' },
]

export function CourseMaterials({ entries }: { entries?: Entry[] }) {
  // Номер страницы в общей книге становится известен после сборки всех глав.
  function documentLink({ file, title }: Material, chapter?: Chapter) {
    if (entries) {
      const page = entries.find((item) => item.kind === 'original' && item.file === file)?.start
      if (!page) throw Error('В книге нет документа ' + file)
      return (
        <span className={s.reference}>
          {chapter && title}
          <strong data-page={page}>{page}</strong>
        </span>
      )
    }
    const label = chapter ? title + ' ' + chapter.n : title
    const description = chapter ? label + '. ' + chapter.title : label
    return (
      <a
        href={blobUrl(file)}
        target="_blank"
        rel="noopener"
        aria-label={'Открыть PDF · ' + description}
        title={description + ' · Открыть PDF в новой вкладке'}
      >
        <PdfLabel>{label}</PdfLabel>
      </a>
    )
  }

  return (
    <Section {...mapSections.materials}>
      <div className={s.directory}>
        <p>
          {entries
            ? 'Номера страниц ведут к началу каждого документа преподавателя.'
            : 'Все материалы преподавателя открываются в формате PDF в новой вкладке.'}
        </p>
        <ul className={s.general}>
          {general.map((item) => (
            <li key={item.file}>
              {entries && <span>{item.title}</span>}
              {documentLink(item)}
            </li>
          ))}
        </ul>
        <div className={s.chapters} role="group" aria-label="Лекции и практические задания">
          {chapters.map((chapter) => {
            const [lecture, practice] = chapterFiles(chapter.n)
            return (
              <Card key={chapter.n} title={`${chapter.n}. ${chapter.title}`} color="var(--s1)">
                <div className={s.links}>
                  {documentLink(lecture, chapter)}
                  {practice && documentLink(practice, chapter)}
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </Section>
  )
}
