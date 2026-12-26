/** Виртуальный модуль сборки: имя PDF → data-URL. Заполняется плагином `inline-pdfs`. */
declare module 'virtual:pdf-data' {
  const data: Record<string, string>
  export default data
}
