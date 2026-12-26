import pdfData from 'virtual:pdf-data'

export type Material = {
  /** имя файла в папке материалов, например `lecture-01-functional.pdf` */
  file: string
  title: string
  size: number
}

function pdf(file: string, title: string, size: number): Material {
  return { file, title, size }
}

/**
 * PDF вшиты в сборку (см. плагин `vite-plugins/inline-pdfs.ts`), поэтому
 * браузер показывает их из памяти. Data-URL держим, но blob-URL считаем один
 * раз на файл: крупный PDF (3,7 МБ) в base64 разбирать повторно незачем.
 */
const blobUrls = new Map<string, string>()

export function blobUrl(key: string) {
  const cached = blobUrls.get(key)
  if (cached) return cached

  const dataUrl = pdfData[key]
  if (!dataUrl) throw new Error(`Отсутствует PDF ${key}`)

  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)

  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  blobUrls.set(key, url)
  return url
}

export const GENERAL_MATERIALS = [
  pdf('program.pdf', 'Программа экзамена', 214_444),
  pdf('questions.pdf', 'Вопросы и литература', 206_020),
]
