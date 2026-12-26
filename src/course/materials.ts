import pdfData from 'virtual:pdf-data'

export type Material = {
  /** имя файла в папке материалов, например `lecture-01-functional.pdf` */
  file: string
  title: string
  kind: string
  size: number
}

function pdf(file: string, title: string, kind: string, size: number): Material {
  return { file, title, kind, size }
}

/** Скачивание под именами из папки материалов: латиница без пробелов. */
function fileName(m: Material) {
  return m.file.split('/').pop() ?? m.file
}

/**
 * PDF вшиты в сборку (см. плагин `vite-plugins/inline-pdfs.ts`), поэтому
 * браузер показывает их из памяти. Data-URL держим, но blob-URL считаем один
 * раз на файл: крупный PDF (4,2 МБ) в base64 разбирать повторно незачем.
 */
const blobUrls = new Map<string, string>()

function blobUrl(m: Material): string | null {
  const key = fileName(m)
  const cached = blobUrls.get(key)
  if (cached) return cached

  const dataUrl = pdfData[key]
  if (!dataUrl) return null

  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)

  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  blobUrls.set(key, url)
  return url
}

/** Открывает материал в новой вкладке родным просмотрщиком браузера. */
export function openPdf(m: Material) {
  const url = blobUrl(m)
  if (url) window.open(url, '_blank', 'noopener')
}

/** Скачивает материал под его исходным именем. */
export function downloadPdf(m: Material) {
  const url = blobUrl(m)
  if (!url) return
  const a = document.createElement('a')
  a.href = url
  a.download = fileName(m)
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/**
 * Программа экзамена стоит отдельно: она вынесена в заголовок раздела,
 * а не в список по занятиям.
 */
export const PROGRAM: Material = pdf('program.pdf', 'Программа экзамена', '', 176_678)

/** Общие материалы (не привязаны к конкретному занятию). */
export const EXTRA_MATERIALS: Material[] = [
  pdf('problems-fan.pdf', 'Задачи по функциональному анализу', '', 4_222_447),
]

/**
 * Библиотека PDF-материалов. Файлы лежат в `public/materials` (имена латиницей
 * без пробелов — имя не ломается в любой ОС), подпись задаётся здесь.
 * Размеры посчитаны по самим файлам: при замене PDF их стоит обновить.
 */
export const MATERIAL_GROUPS: { lesson: string; items: Material[] }[] = [
  {
    lesson: 'Занятие 1',
    items: [
      pdf('lecture-01-functional.pdf', 'Лекция: Функциональный анализ', 'лекция', 783_450),
      pdf('practice-01-functional.pdf', 'Практика: Функциональный анализ', 'практическое задание', 158_126),
    ],
  },
  {
    lesson: 'Занятие 2',
    items: [
      pdf('lecture-02-pde.pdf', 'Лекция: УрЧП и математическая физика', 'лекция', 360_507),
      pdf('practice-02-pde.pdf', 'Практика: УрЧП и математическая физика', 'практическое задание', 113_082),
    ],
  },
  {
    lesson: 'Занятие 3',
    items: [
      pdf('lecture-03-probability.pdf', 'Лекция: Теория вероятностей', 'лекция', 706_072),
      pdf('practice-03-probability.pdf', 'Практика: Теория вероятностей', 'практическое задание', 189_272),
    ],
  },
  {
    lesson: 'Занятие 4',
    items: [
      pdf('lecture-04-statistics.pdf', 'Лекция: Математическая статистика', 'лекция', 469_866),
      pdf('practice-04-statistics.pdf', 'Практика: Математическая статистика', 'практическое задание', 100_275),
    ],
  },
  {
    lesson: 'Занятие 5',
    items: [
      pdf('lecture-05-linear-algebra.pdf', 'Лекция: Численная линейная алгебра', 'лекция', 315_316),
      pdf('practice-05-linear-algebra.pdf', 'Практика: Численная линейная алгебра', 'практическое задание', 146_302),
    ],
  },
  {
    lesson: 'Занятие 7',
    items: [
      pdf('lecture-07-nonlinear.pdf', 'Лекция: Нелинейные уравнения', 'лекция', 295_953),
      pdf('practice-07-nonlinear.pdf', 'Практика: Нелинейные уравнения', 'практическое задание', 185_473),
    ],
  },
]
